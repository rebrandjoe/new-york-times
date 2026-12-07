const steps = ["Read", "Understand", "Verify", "Attribute", "Write", "Publish"];

export function WhoIAm() {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-3xl space-y-5 text-base leading-relaxed text-gray-secondary-light sm:text-lg">
        <p>
          Joseph Mmwa is a Kenyan health journalist and the founder and editor of
          The Mmwa Health Network, a Kenyan health news publication focused on making health
          and medical news clear, accessible and meaningful to everyone.
        </p>
        <p>
          I follow important health developments across Kenya, Africa and the
          world, from medical research and vaccines to HIV, cancer, infectious
          diseases, public health, healthcare policy and emerging medical
          technologies.
        </p>
        <p>
          My work is about finding the stories that matter, understanding what
          they mean, verifying information, tracing claims to their original
          sources and presenting the evidence clearly. I aim to put people at
          the centre of health reporting, helping readers understand not only
          what is happening, but why it matters.
        </p>
        <p>
          Through my digital platforms, I reach a combined audience of more than
          180,000 followers.
        </p>

        <p className="!mt-8 font-semibold text-offwhite">
          My approach to journalism is simple:
        </p>

        <div className="!mt-3 flex flex-wrap items-center gap-x-3 gap-y-3">
          {steps.map((step, i) => (
            <div key={step} className="flex items-center gap-3">
              <span className="border border-charcoal px-4 py-2 text-sm font-semibold text-offwhite">
                {step}
              </span>
              {i < steps.length - 1 && (
                <span className="text-accent" aria-hidden="true">
                  →
                </span>
              )}
            </div>
          ))}
        </div>

        <p className="!mt-8">
          I envision The Mmwa Health Network as a global platform that connects African health
          and medical research with audiences around the world, while bringing important global
          health developments to African audiences. I also aim to make it a trusted source of
          credible health news for policymakers, healthcare professionals, researchers and the
          general public, connecting the people, knowledge and evidence shaping health and
          medicine worldwide. Through this network, I hope to bridge the gap between research,
          policy and public understanding, ensuring that important health and medical stories
          shaping our world do not go unnoticed and reach the audiences, decision-makers and
          communities who need to know about them.
        </p>
      </div>
    </section>
  );
}
