import { addApprovedTraining, removeTraining, saveNamedTraining, saveTrainingProfile, updateTraining } from "@/lib/research/training";
import { requireResearchUser } from "@/lib/research/guard";

export const metadata = { title: "Training | Research Desk" };

export default async function TrainingPage() {
  const { supabase } = await requireResearchUser();
  const [{ data: profile }, { data: notes }] = await Promise.all([
    supabase.from("editorial_style_profiles").select("principles").limit(1),
    supabase.from("editorial_memory").select("id, topic, note, created_at").like("topic", "training-approved:%").order("created_at", { ascending: false }),
  ]);

  return (
    <>
      <p className="rd-kicker">Training</p>
      <h1 className="rd-title">Editorial memory</h1>
      <p className="rd-lead">
        Only what you save here is treated as approved training. Pasted investigations are not added automatically.
      </p>
      <form action={saveTrainingProfile} className="rd-form">
        <label>
          Standing instructions
          <textarea name="principles" rows={6} defaultValue={profile?.[0]?.principles ?? ""} />
        </label>
        <button className="rd-btn" type="submit">
          Save instructions
        </button>
      </form>
      <form action={saveNamedTraining} className="rd-form">
        <input type="hidden" name="topic" value="training-approved:Source preferences" />
        <label>
          Source preferences
          <textarea name="note" rows={4} defaultValue={(notes ?? []).find((note) => note.topic === "training-approved:Source preferences")?.note ?? ""} />
        </label>
        <button className="rd-btn" type="submit">Save source preferences</button>
      </form>
      <form action={saveNamedTraining} className="rd-form">
        <input type="hidden" name="topic" value="training-approved:Fact-checking rules" />
        <label>
          Fact-checking rules
          <textarea name="note" rows={4} defaultValue={(notes ?? []).find((note) => note.topic === "training-approved:Fact-checking rules")?.note ?? ""} />
        </label>
        <button className="rd-btn" type="submit">Save fact-checking rules</button>
      </form>
      <form action={addApprovedTraining} className="rd-form">
        <label>
          Example title
          <input name="title" />
        </label>
        <label>
          Approved example or rule
          <textarea name="note" rows={5} />
        </label>
        <button className="rd-btn" type="submit">
          Approve for training
        </button>
      </form>
      <ul className="rd-list">
        {(notes ?? []).map((note) => (
          <li key={note.id} className="rd-row">
            <form action={updateTraining} className="rd-form">
              <input type="hidden" name="id" value={note.id} />
              <label>
                {note.topic.replace("training-approved:", "")}
                <textarea name="note" rows={4} defaultValue={note.note} />
              </label>
              <button className="rd-btn" type="submit">Save edit</button>
            </form>
            <form action={removeTraining}>
              <input type="hidden" name="id" value={note.id} />
              <button className="rd-btn-ghost" type="submit">
                Remove
              </button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
