import { formatPrice, type Product } from "./format";
import { Stars } from "./Stars";

export function ProductCard({
  product,
  storeName,
  liked,
  onToggle,
  busy,
}: {
  product: Product;
  storeName: string;
  liked?: boolean;
  onToggle?: () => void;
  busy?: boolean;
}) {
  return (
    <article className={`product${liked ? " product--liked" : ""}`}>
      <a className="product__img" href={product.url} target="_blank" rel="noreferrer">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.imageUrl} alt={product.title} loading="lazy" referrerPolicy="no-referrer" />
        ) : (
          <span className="product__noimg">Pas d'image</span>
        )}
      </a>
      <div className="product__body">
        <span className="product__store">{storeName}</span>
        <a className="product__title" href={product.url} target="_blank" rel="noreferrer">
          {product.title}
        </a>
        {product.brand && <span className="product__brand">{product.brand}</span>}
        <Stars rating={product.rating} count={product.reviewCount} />
        <div className="product__foot">
          <span className="product__price">
            {formatPrice(product.price)}
            {product.regularPrice && <s>{formatPrice(product.regularPrice)}</s>}
          </span>
          {onToggle && (
            <button
              className={`like${liked ? " like--on" : ""}`}
              onClick={onToggle}
              disabled={busy}
              aria-pressed={liked}
              title={liked ? "Retirer du catalogue" : "Ajouter au catalogue"}
            >
              {liked ? "♥ Choisi" : "♡ Choisir"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
