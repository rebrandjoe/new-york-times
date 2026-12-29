import type { createResearchClient } from "./supabase-server";
import { assessClaim, claimSentences, coveragePercent, searchTerms } from "./assess";
import { nextInstructionTurn, readActivity, readTurns, splitWorkspace, type ActivityEvent } from "./workspace-text";
import { liveResearch } from "./live-research";
import { newsroomReport } from "./newsroom-report";

type Client = Awaited<ReturnType<typeof createResearchClient>>;

export type Stage = {
  id: string;
  label: string;
  status: "queued" | "running" | "completed" | "failed";
  detail: string;
  progress: number;
};

const ACTIVITY = "desk:activity";
const MATERIAL = "desk:material";
const INSTRUCTIONS = "desk:instructions";
const SOURCE = "desk:source";
const TURNS = "desk:turns";

async function note(supabase: Client, sessionId: string, topic: string) {
  const { data } = await supabase
    .from("editorial_memory")
    .select("id, note")
    .eq("session_id", sessionId)
    .eq("topic", topic)
    .order("created_at", { ascending: false })
    .limit(1);
  return data?.[0] ?? null;
}

async function writeActivity(supabase: Client, userId: string, sessionId: string, stages: Stage[], events: ActivityEvent[]) {
  const payload = JSON.stringify({ updatedAt: new Date().toISOString(), stages, events });
  const existing = await note(supabase, sessionId, ACTIVITY);
  if (existing) {
    await supabase.from("editorial_memory").update({ note: payload }).eq("id", existing.id);
    return;
  }
  await supabase.from("editorial_memory").insert({
    owner_id: userId,
    session_id: sessionId,
    topic: ACTIVITY,
    note: payload,
  });
}

function stripHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchText(url: string) {
  const response = await fetch(url, {
    headers: { "user-agent": "MMWA-Research-Desk/1.0" },
    signal: AbortSignal.timeout(8000),
    redirect: "follow",
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.text();
}

function mmwaLinks(html: string) {
  const found: { url: string; title: string }[] = [];
  const re = /href="(https:\/\/josephmmwa\.com)?(\/article\/[^"#?]+)"[^>]*>([^<]{8,180})</g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) && found.length < 5) {
    const url = `https://josephmmwa.com${match[2]}`;
    const title = stripHtml(match[3]);
    if (!found.some((item) => item.url === url)) found.push({ url, title });
  }
  return found;
}

function rssItems(xml: string) {
  const items: { title: string; url: string }[] = [];
  const blocks = xml.split("<item>").slice(1, 12);
  for (const block of blocks) {
    const title = block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/)?.[1]?.trim() ?? "";
    const url = block.match(/<link>([\s\S]*?)<\/link>/)?.[1]?.trim() ?? "";
    if (title && url.startsWith("http")) items.push({ title: stripHtml(title), url });
  }
  return items;
}

function relevant(text: string, terms: string[]) {
  const hay = text.toLowerCase();
  return terms.filter((term) => hay.includes(term)).length;
}

export async function runInvestigation(supabase: Client, userId: string, sessionId: string) {
  const stages: Stage[] = [
    { id: "read", label: "Reading submitted material", status: "queued", detail: "", progress: 0 },
    { id: "archive", label: "Searching JosephMmwa.com", status: "queued", detail: "", progress: 0 },
    { id: "official", label: "Searching official health sources", status: "queued", detail: "", progress: 0 },
    { id: "external", label: "Searching external publications", status: "queued", detail: "", progress: 0 },
    { id: "claims", label: "Checking claims against retrieved text", status: "queued", detail: "", progress: 0 },
    { id: "report", label: "Preparing the research report", status: "queued", detail: "", progress: 0 },
  ];
  const events: ActivityEvent[] = readActivity((await note(supabase, sessionId, ACTIVITY))?.note ?? "");
  const mark = async (id: string, status: Stage["status"], detail: string, progress: number) => {
    const stage = stages.find((item) => item.id === id);
    if (!stage) return;
    stage.status = status;
    stage.detail = detail;
    stage.progress = progress;
    events.push({
      id: crypto.randomUUID(),
      label: stage.label,
      status: status === "queued" ? "pending" : status,
      detail,
      at: new Date().toISOString(),
    });
    await writeActivity(supabase, userId, sessionId, stages, events);
  };
  const noteEvent = async (label: string, status: ActivityEvent["status"], detail: string) => {
    events.push({ id: crypto.randomUUID(), label, status, detail, at: new Date().toISOString() });
    await writeActivity(supabase, userId, sessionId, stages, events);
  };

  await supabase.from("research_sessions").update({ status: "investigating" }).eq("id", sessionId);
  await mark("read", "running", "Loading the saved article and instructions.", 10);

  const storedMaterial = (await note(supabase, sessionId, MATERIAL))?.note ?? "";
  const storedInstructions = (await note(supabase, sessionId, INSTRUCTIONS))?.note ?? "";
  const storedSource = (await note(supabase, sessionId, SOURCE))?.note ?? "";
  const split = splitWorkspace(storedMaterial);
  const material = split.source.length >= 40 ? split.source : storedSource.length >= 40 ? storedSource : storedMaterial;
  const instructions = [storedInstructions, split.instructions].filter(Boolean).join("\n");
  const turnRecord = await note(supabase, sessionId, TURNS);
  const turns = nextInstructionTurn(readTurns(turnRecord?.note ?? ""), instructions);
  const turnPayload = JSON.stringify(turns);
  if (turnRecord) {
    if (turnRecord.note !== turnPayload) await supabase.from("editorial_memory").update({ note: turnPayload }).eq("id", turnRecord.id);
  } else if (turns.length > 0) {
    await supabase.from("editorial_memory").insert({
      owner_id: userId,
      session_id: sessionId,
      topic: TURNS,
      note: turnPayload,
    });
  }
  const { data: training } = await supabase
    .from("editorial_memory")
    .select("topic, note")
    .is("session_id", null)
    .like("topic", "training-approved:%");
  const { data: profile } = await supabase.from("editorial_style_profiles").select("principles").limit(1);

  if (material.trim().length < 12) {
    await mark("read", "failed", "Paste an article or a question of at least a few sentences before starting.", 100);
    await supabase.from("research_sessions").update({ status: "open" }).eq("id", sessionId);
    return;
  }
  await mark("read", "completed", `Read ${material.trim().length} characters. Instructions: ${instructions.trim() ? "saved" : "none"}.`, 100);

  const terms = searchTerms(`${material} ${instructions}`, 8);
  const query = terms.slice(0, 4).join(" ");

  const [{ data: storedSources }, { data: storedPassages }, { data: storedClaims }] = await Promise.all([
    supabase.from("research_sources").select("id, title, url").eq("session_id", sessionId),
    supabase.from("research_passages").select("id, body, source_id").eq("session_id", sessionId),
    supabase.from("research_claims").select("statement, position").eq("session_id", sessionId),
  ]);
  const knownUrls = new Set((storedSources ?? []).map((source) => source.url).filter((url): url is string => Boolean(url)));
  const passages: { id: string; body: string; title: string; url: string }[] = (storedPassages ?? []).map((passage) => {
    const source = (storedSources ?? []).find((item) => item.id === passage.source_id);
    return { id: passage.id, body: passage.body, title: source?.title ?? "", url: source?.url ?? "" };
  });
  const seenClaims = new Set((storedClaims ?? []).map((claim) => claim.statement));
  let claimPosition = (storedClaims ?? []).reduce((max, claim) => Math.max(max, claim.position), -1) + 1;

  await mark("archive", "running", `Query: ${query || "none"}.`, 20);
  try {
    const html = await fetchText(`https://josephmmwa.com/search?q=${encodeURIComponent(query)}`);
    const links = mmwaLinks(html).filter((link) => relevant(`${link.title} ${link.url}`, terms) > 0 || linksFallback(html));
    const chosen = (links.length > 0 ? links : mmwaLinks(html)).slice(0, 3);
    if (chosen.length === 0) {
      await mark("archive", "completed", "The public search page returned no article links for this query.", 100);
    } else {
      for (const link of chosen) {
        if (knownUrls.has(link.url)) {
          await noteEvent("Archived article already saved", "completed", link.url);
          continue;
        }
        await noteEvent("Opening archived article", "running", link.url);
        let body = "";
        try {
          body = stripHtml(await fetchText(link.url)).slice(0, 1200);
          await noteEvent("Opening archived article", body.startsWith("This page could not") ? "failed" : "completed", link.url);
        } catch (error) {
          body = "This page could not be retrieved in full. Only the search listing was available.";
          await noteEvent("Opening archived article", "failed", error instanceof Error ? error.message : link.url);
        }
        const { data: source } = await supabase
          .from("research_sources")
          .insert({
            owner_id: userId,
            session_id: sessionId,
            kind: "mmwa_article",
            source_tier: "secondary",
            title: link.title || link.url,
            url: link.url,
            institution: "The Mmwa Health Network",
            retrieved_at: new Date().toISOString(),
          })
          .select("id")
          .single();
        if (!source) continue;
        const { data: passage } = await supabase
          .from("research_passages")
          .insert({
            owner_id: userId,
            session_id: sessionId,
            source_id: source.id,
            body,
            locator: body.startsWith("This page could not") ? "search-listing" : "article",
          })
          .select("id")
          .single();
        if (passage) {
          passages.push({ id: passage.id, body, title: link.title, url: link.url });
          knownUrls.add(link.url);
        }
      }
      await mark("archive", "completed", `Retrieved ${chosen.length} Mmwa Health Network article listing${chosen.length === 1 ? "" : "s"}.`, 100);
    }
  } catch (error) {
    await mark("archive", "failed", error instanceof Error ? error.message : "The public site search could not be reached.", 100);
  }

  await mark("official", "running", "Checking the WHO news feed.", 30);
  const provisionalOfficial: string[] = [];
  try {
    const xml = await fetchText("https://www.who.int/rss-feeds/news-english.xml");
    const items = rssItems(xml)
      .map((item) => ({ ...item, score: relevant(item.title, terms) }))
      .filter((item) => item.score > 0)
      .slice(0, 3);
    for (const item of items) {
      if (knownUrls.has(item.url)) {
        await noteEvent("Official source already saved", "completed", item.url);
        continue;
      }
      await noteEvent("Retrieving official source", "running", item.url);
      let body = item.title;
      try {
        body = stripHtml(await fetchText(item.url)).slice(0, 1200) || item.title;
        await noteEvent("Retrieving official source", "completed", item.url);
      } catch (error) {
        body = `The WHO page could not be retrieved in full. Listing title: ${item.title}`;
        await noteEvent("Retrieving official source", "failed", error instanceof Error ? error.message : item.url);
      }
      const { data: source } = await supabase
        .from("research_sources")
        .insert({
          owner_id: userId,
          session_id: sessionId,
          kind: "official",
          source_tier: "primary",
          title: item.title,
          url: item.url,
          institution: "World Health Organization",
          retrieved_at: new Date().toISOString(),
        })
        .select("id")
        .single();
      if (!source) continue;
      provisionalOfficial.push(source.id);
      const { data: passage } = await supabase
        .from("research_passages")
        .insert({
          owner_id: userId,
          session_id: sessionId,
          source_id: source.id,
          body,
          locator: body.startsWith("The WHO page") ? "feed-listing" : "page",
        })
        .select("id")
        .single();
      if (passage) {
        passages.push({ id: passage.id, body, title: item.title, url: item.url });
        knownUrls.add(item.url);
      }
    }
    await mark(
      "official",
      "completed",
      items.length
        ? `WHO news feed returned ${items.length} title match${items.length === 1 ? "" : "es"}. Africa CDC and the Kenya Ministry of Health were not queried: no search connector is configured for those sites.`
        : "WHO news feed returned no title that shares the search terms. Other official sites were not queried.",
      100
    );
  } catch (error) {
    await mark("official", "failed", error instanceof Error ? error.message : "WHO feed could not be retrieved.", 100);
  }

  const readSources: { title: string; url: string | null; publishedAt: string | null }[] = [];
  const unreadSources: { title: string; url: string | null }[] = [];
  let modelNotes = "";
  await mark("external", "running", "Starting live web research: Gemini primary, Grok fallback.", 40);
  const live = await liveResearch({
    material,
    instructions,
    training: [...(profile ?? []).map((row) => row.principles), ...(training ?? []).map((row) => row.note)].filter(Boolean),
    onEvent: noteEvent,
  });
  modelNotes = live.analysis;
  for (const source of live.sources) {
    if (knownUrls.has(source.url)) {
      await noteEvent("Source already saved", "completed", source.url);
      continue;
    }
    const { data: row } = await supabase
      .from("research_sources")
      .insert({
        owner_id: userId,
        session_id: sessionId,
        kind: source.kind,
        source_tier: source.kind === "official" || source.kind === "peer_reviewed" ? "primary" : "secondary",
        title: source.title,
        url: source.url,
        institution: source.publisher,
        published_at: source.publishedAt,
        retrieved_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (!row) continue;
    knownUrls.add(source.url);
    const body = source.opened
      ? source.passage
      : "This page was not retrieved in full. A search snippet is not treated as verification.";
    const { data: passage } = await supabase
      .from("research_passages")
      .insert({
        owner_id: userId,
        session_id: sessionId,
        source_id: row.id,
        body,
        locator: source.opened ? `search: ${source.query.slice(0, 180)}` : "not-opened",
      })
      .select("id")
      .single();
    if (passage && source.opened) {
      passages.push({ id: passage.id, body, title: source.title, url: source.url });
      readSources.push({ title: source.title, url: source.url, publishedAt: source.publishedAt });
    } else if (!source.opened) {
      unreadSources.push({ title: source.title, url: source.url });
    }
  }
  await mark("external", live.ok ? "completed" : "failed", live.message, 100);

  const openedLive = live.sources.filter((source) => source.opened);
  if (!live.ok || openedLive.length === 0) {
    if (openedLive.length === 0 && provisionalOfficial.length > 0) {
      await supabase.from("research_passages").delete().in("source_id", provisionalOfficial);
      await supabase.from("research_sources").delete().in("id", provisionalOfficial);
    }
    await noteEvent("Research incomplete", "failed", live.message);
    await mark("report", "failed", live.message, 100);
    await supabase.from("research_sessions").update({ status: "open" }).eq("id", sessionId);
    return;
  }

  await mark("claims", "running", "Comparing sentences in the pasted material with retrieved passages.", 60);
  const statements = claimSentences(material, 6).filter((statement) => !seenClaims.has(statement));
  let withPassage = 0;
  const labels: string[] = [];
  for (const statement of statements) {
    const decision = assessClaim(statement, passages.map((passage) => passage.body));
    const { data: claim } = await supabase
      .from("research_claims")
      .insert({ owner_id: userId, session_id: sessionId, statement, position: claimPosition })
      .select("id")
      .single();
    if (!claim) continue;
    claimPosition += 1;
    seenClaims.add(statement);
    const initial = decision.status === "supported" ? "unverified" : decision.status;
    const { data: assessment } = await supabase
      .from("claim_assessments")
      .insert({
        owner_id: userId,
        session_id: sessionId,
        claim_id: claim.id,
        status: initial,
        rationale: decision.rationale,
      })
      .select("id")
      .single();
    if (!assessment) continue;
    let label = decision.label;
    if (decision.passageIndex != null) {
      const passage = passages[decision.passageIndex];
      if (passage) {
        await supabase.from("claim_assessment_passages").insert({
          assessment_id: assessment.id,
          passage_id: passage.id,
          session_id: sessionId,
        });
        withPassage += 1;
        if (decision.status === "supported") {
          const { error } = await supabase
            .from("claim_assessments")
            .update({ status: "supported", rationale: decision.rationale })
            .eq("id", assessment.id);
          if (error) {
            label = "HOLD";
            await supabase
              .from("claim_assessments")
              .update({
                status: "requires_human_confirmation",
                rationale: `${decision.rationale} The supported status could not be stored: ${error.message}`,
              })
              .eq("id", assessment.id);
          }
        }
      }
    }
    labels.push(`${label}: ${statement.slice(0, 140)}`);
  }
  await mark("claims", "completed", statements.length ? `Assessed ${statements.length} sentences.` : "No sentence was long enough to assess.", 100);

  await mark("report", "running", "Writing the report from the records saved above.", 80);
  const evidenceCoverage = coveragePercent(statements.length, withPassage);
  const trainingNotes = [
    ...(profile ?? []).map((row) => row.principles),
    ...(training ?? []).map((row) => row.note),
  ].filter(Boolean);
  const summary = newsroomReport({
    labels,
    read: passages.map((passage) => ({
      title: passage.title,
      url: passage.url,
      publishedAt: readSources.find((source) => source.url === passage.url)?.publishedAt ?? null,
    })),
    unread: unreadSources,
    notes: modelNotes,
    coverage: evidenceCoverage,
  });

  const { data: report } = await supabase
    .from("research_reports")
    .insert({ owner_id: userId, session_id: sessionId, summary })
    .select("id")
    .single();
  if (report) {
    const items = [
      ...labels.map((body) => ({ kind: "finding" as const, body })),
      {
        kind: "question" as const,
        body: passages.length
          ? "Read each VIEW SOURCE page before treating a HOLD or PASS label as publishable."
          : "No source page was saved. Do not publish from this run.",
      },
    ];
    if (trainingNotes[0]) {
      items.push({
        kind: "question",
        body: `Approved training to apply while editing, not as a fact: ${trainingNotes[0].slice(0, 500)}`,
      });
    }
    await supabase.from("research_report_items").insert(
      items.map((item, position) => ({
        report_id: report.id,
        session_id: sessionId,
        kind: item.kind,
        body: item.body,
        position,
      }))
    );
  }

  const headline = material.trim().split("\n")[0]?.slice(0, 90) || "Health investigation";
  await supabase.from("seo_observations").insert({
    owner_id: userId,
    session_id: sessionId,
    provider: "none",
    subject: query || headline,
    measured: null,
    recommendation: [
      "These are editorial suggestions from the pasted text, not measured search demand.",
      `Primary terms: ${terms.slice(0, 3).join(", ") || "none"}.`,
      `Secondary terms: ${terms.slice(3, 8).join(", ") || "none"}.`,
      `Suggested headline: ${headline}.`,
      `Suggested slug: ${headline.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "investigation"}.`,
      "Search impressions, clicks, click-through rate and average position are unavailable.",
    ].join(" "),
  });

  await supabase
    .from("research_sessions")
    .update({ status: report ? "report_ready" : "open" })
    .eq("id", sessionId);
  await mark("report", report ? "completed" : "failed", report ? "Research completed." : "The report row was not saved.", 100);
  if (report) await noteEvent("Research completed", "completed", "The report is in the writing area.");
}

function linksFallback(html: string) {
  return /\/article\//.test(html);
}
