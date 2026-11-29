export default function ProductSkeleton() {

  return (
    <main
      className="hero-section"
      role="status"
      aria-label="Loading product"
      aria-busy="true"
    >
      <div className="site-container grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">

        <div className="hero-image-frame">
          <div className="hero-image product-skeleton-block"/>
        </div>

        <div className="space-y-6">

          <div className="product-skeleton-block h-8 w-32 rounded-full"/>

          <div className="space-y-3">
            <div className="product-skeleton-block h-12 md:h-16 w-11/12 rounded-xl"/>
            <div className="product-skeleton-block h-7 w-3/4 rounded-lg"/>
          </div>

          <div className="product-skeleton-block h-12 w-48 rounded-lg"/>

          <div className="product-skeleton-block h-5 w-32 rounded"/>

          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map(item => (
              <div
                key={item}
                className="product-skeleton-block h-7 rounded-lg"
              />
            ))}
          </div>

          <div className="flex gap-3">
            <div className="product-skeleton-block w-32 h-14 rounded-xl"/>
            <div className="product-skeleton-block flex-1 h-14 rounded-xl"/>
          </div>

          <div className="product-skeleton-block h-14 w-full rounded-xl"/>

        </div>

      </div>
    </main>
  );
}
