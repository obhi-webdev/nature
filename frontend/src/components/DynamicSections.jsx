import { ArrowRight } from "lucide-react";

export default function DynamicSections({
  sections = [],
  canOrder,
  onOrder,
  buttonText,
}) {
  return sections.filter(section => section.enabled).map((section, i) => (
    <section
      key={i}
      className={`section-spacing ${
        i % 2 === 0 ? "bg-white" : "bg-[#f4f6ef]"
      }`}
    >
      <div className="site-container">

        {section.title && (
          <div className="section-heading">
            <h2>{section.title}</h2>
          </div>
        )}

        {section.description && (
          <p className="max-w-3xl mx-auto text-center text-gray-600 leading-relaxed whitespace-pre-line mb-8">
            {section.description}
          </p>
        )}

        {section.image && (
          <img
            src={section.image}
            alt={section.title || "Section image"}
            loading="lazy"
            decoding="async"
            className="w-full max-h-[650px] object-contain rounded-2xl mb-8"
          />
        )}

        {section.type === "faq" ? (
          <div className="max-w-3xl mx-auto space-y-4">
            {section.items.map((item, j) => (
              <details
                key={j}
                className="bg-white border border-gray-200 p-5 rounded-xl"
              >
                <summary className="font-semibold cursor-pointer">
                  {item.title}
                </summary>
                <p className="text-gray-600 mt-4 leading-relaxed whitespace-pre-line">
                  {item.text}
                </p>
              </details>
            ))}
          </div>
        ) : section.type === "cta" ? (
          <div className="flex justify-center">
            <button
              disabled={!canOrder}
              onClick={onOrder}
              className="primary-button"
            >
              {buttonText || "এখনই অর্ডার করুন"}
              <ArrowRight size={18}/>
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">

            {section.items.map((item, j) => (
              <article key={j} className="benefit-card">

                {item.image && (
                  <img
                    src={item.image}
                    alt={item.title || "Content image"}
                    loading="lazy"
            decoding="async"
                    className="w-full max-h-64 object-contain rounded-xl mb-4"
                  />
                )}

                <h3 className="font-bold text-lg">
                  {item.title}
                </h3>

                <p className="text-gray-600 mt-3 leading-relaxed whitespace-pre-line">
                  {item.text}
                </p>

              </article>
            ))}

          </div>
        )}

      </div>
    </section>
  ));
}
