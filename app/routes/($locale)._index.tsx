import {Link, useLoaderData} from 'react-router';
import {Image, Money} from '@shopify/hydrogen';
import {useParallax} from 'react-scroll-parallax';
import type {Route} from './+types/($locale)._index';
import type {
  FeaturedPieceFragment,
  ProductCardFragment,
  VideoMediaFragment,
} from 'storefrontapi.generated';
import {PRODUCT_CARD_FRAGMENT, VIDEO_FRAGMENT} from '~/lib/fragments';
import {useLocalePath, useT} from '~/lib/i18n';
import {Reveal} from '~/components/Reveal';
import {AutoVideo} from '~/components/AutoVideo';
import {ProductLink} from '~/components/ProductLink';
import {NewsletterBanner} from '~/components/NewsletterBanner';
import {FloatingPins} from '~/components/three/FloatingPins';
import {FloatingButtons} from '~/components/three/FloatingButtons';
import {BerryFrame} from '~/components/three/BerryFrame';

export const meta: Route.MetaFunction = ({data}) => [
  {
    title: data?.campaign
      ? `${data.campaign.title} — Terribelle Couture`
      : 'Terribelle Couture — made to measure',
  },
  {
    name: 'description',
    content:
      'Terribelle Couture: bridal gowns, veils, corsetry and evening pieces made with vintage techniques — exclusive, limited and made to your measurements.',
  },
];

type Img = {
  url: string;
  altText?: string | null;
  width?: number | null;
  height?: number | null;
};
type Campaign = {
  title: string;
  ctaLabel: string | null;
  collection: {handle: string; title: string} | null;
  videos: VideoMediaFragment[];
  poster: Img | null;
};

const isVideo = (n: unknown): n is VideoMediaFragment =>
  !!n && typeof n === 'object' && 'sources' in n;
const isPiece = (n: unknown): n is FeaturedPieceFragment =>
  !!n && typeof n === 'object' && 'handle' in n && 'images' in n;

export async function loader({context}: Route.LoaderArgs) {
  const {storefront} = context;
  const data = await storefront.query(HOME_QUERY, {
    cache: storefront.CacheShort(),
  });

  // The campaign switched to "Featured" in Shopify wins; fallback: Product feed → Featured campaign.
  const flagged = data.campaigns.nodes.find(
    (m) => m.featured?.value === 'true',
  );
  const c = flagged ?? data.feed?.campaign?.reference;
  let campaign: Campaign | null = null;
  let promo: VideoMediaFragment[] = [];
  if (c && 'title' in c) {
    const col = c.collection?.reference;
    promo =
      col && 'videos' in col
        ? (col.videos?.references?.nodes ?? []).filter(isVideo)
        : [];
    const primary = c.video?.reference;
    const secondary = c.videoSecondary?.reference;
    const videos = [primary, secondary ?? promo[0]].filter(isVideo);
    const img = c.poster?.reference;
    campaign = {
      title: c.title?.value ?? '',
      ctaLabel: c.cta?.value ?? null,
      collection:
        col && 'handle' in col ? {handle: col.handle, title: col.title} : null,
      videos,
      poster: img && 'image' in img && img.image ? img.image : null,
    };
  }

  const feedVideo = data.feed?.featuredVideo?.reference;
  const featuredVideo = isVideo(feedVideo)
    ? feedVideo
    : (promo[1] ?? promo[0] ?? null);
  const pieces = (data.feed?.pieces?.references?.nodes ?? [])
    .filter(isPiece)
    .slice(0, 2);
  const fallbackPieces = data.products.nodes.slice(0, 2);
  const bespoke =
    data.products.nodes.find((p) => p.bespoke?.value === 'true') ??
    data.products.nodes[0] ??
    null;

  return {
    campaign,
    featuredVideo,
    pieces: pieces.length ? pieces : fallbackPieces,
    bespoke,
    fallbackImage: data.products.nodes[0]?.images.nodes[0] ?? null,
  };
}

export default function Home() {
  const {campaign, featuredVideo, pieces, bespoke, fallbackImage} =
    useLoaderData<typeof loader>();
  return (
    <div className="home">
      <OvalHero campaign={campaign} fallbackImage={fallbackImage} />
      <FeaturedPieces
        pieces={pieces}
        video={featuredVideo}
        collectionHandle={campaign?.collection?.handle ?? null}
      />
      <MadeToMeasure product={bespoke} />
      <NewsletterBanner />
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * 1. Hero: video(s) in oval cut-outs, VHS grain, belladonna berries framing the
 *    ovals, cursive title. Laptop: two ovals side by side, title across the
 *    bottom. Phone: one oval with the title curving around it.
 * ------------------------------------------------------------------------- */
function OvalHero({
  campaign,
  fallbackImage,
}: {
  campaign: Campaign | null;
  fallbackImage: Img | null;
}) {
  const t = useT();
  const to = useLocalePath();
  const title = campaign?.title || campaign?.collection?.title || 'Terribelle';
  const href = campaign?.collection
    ? `${to('/products')}?collection=${campaign.collection.handle}`
    : to('/products');
  const words = title.split(/\s+/);
  const top = words.slice(0, Math.ceil(words.length / 2)).join(' ');
  const bottom = words.slice(Math.ceil(words.length / 2)).join(' ');
  const [a, b] = campaign?.videos ?? [];
  const still = campaign?.poster ?? fallbackImage;

  const media = (video: VideoMediaFragment | undefined, eager: boolean) =>
    video ? (
      <AutoVideo
        video={video}
        className="oval__video"
        maxHeight={720}
        eager={eager}
      />
    ) : (
      still && (
        <Image
          data={still}
          alt=""
          sizes="(min-width: 48em) 32vw, 80vw"
          loading="eager"
          className="oval__img"
        />
      )
    );

  return (
    <section className="ovals" aria-labelledby="hero-title" data-theme="dark">
      <div className="ovals__stage">
        <div className="oval oval--a grain grain--vhs">{media(a, true)}</div>
        <div className="oval oval--b grain grain--vhs">
          {media(b ?? a, false)}
        </div>

        {/* Phone: the title curves around the single oval. */}
        <svg className="ovals__arc" viewBox="0 0 400 600" aria-hidden="true">
          <defs>
            <path id="arc-top" d="M 40 300 A 160 250 0 0 1 360 300" />
            <path id="arc-bottom" d="M 18 300 A 182 268 0 0 0 382 300" />
          </defs>
          <text className="ovals__arc-text">
            <textPath href="#arc-top" startOffset="50%" textAnchor="middle">
              {top}
            </textPath>
          </text>
          <text className="ovals__arc-text">
            <textPath href="#arc-bottom" startOffset="50%" textAnchor="middle">
              {bottom}
            </textPath>
          </text>
        </svg>

        <BerryFrame className="ovals__berries" />
      </div>

      <h1 id="hero-title" className="ovals__title">
        {title}
      </h1>
      <Link to={href} className="button ovals__cta" viewTransition>
        {campaign?.ctaLabel || t('hero.explore')}
      </Link>
    </section>
  );
}

/* ---------------------------------------------------------------------------
 * 2. Featured pieces: video background; two small square photos stay put in
 *    the centre while descriptions and more photographs drift past at
 *    different speeds (react-scroll-parallax).
 * ------------------------------------------------------------------------- */
function Drift({
  speed,
  className,
  children,
}: {
  speed: number;
  className: string;
  children: React.ReactNode;
}) {
  const {ref} = useParallax<HTMLDivElement>({speed});
  return (
    <div ref={ref as React.RefObject<HTMLDivElement>} className={className}>
      {children}
    </div>
  );
}

type Piece = FeaturedPieceFragment | ProductCardFragment;

/** First two sentences (Shopify joins paragraphs without a space: "skirt.Worn"). */
const summary = (text: string) =>
  text
    .replace(/([.!?])(?=[A-Z])/g, '$1 ')
    .split(/(?<=[.!?])\s+/)
    .slice(0, 2)
    .join(' ');

function FeaturedPieces({
  pieces,
  video,
  collectionHandle,
}: {
  pieces: Piece[];
  video: VideoMediaFragment | null;
  collectionHandle: string | null;
}) {
  const t = useT();
  const to = useLocalePath();
  if (!pieces.length) return null;

  return (
    <section className="fp" aria-labelledby="fp-title" data-theme="dark">
      <div className="fp__stage">
        <div className="fp__bg grain grain--vhs">
          {video ? (
            <AutoVideo video={video} className="fp__video" maxHeight={720} />
          ) : (
            pieces[0].images.nodes[0] && (
              <Image data={pieces[0].images.nodes[0]} alt="" sizes="100vw" />
            )
          )}
        </div>
        <h2 id="fp-title" className="fp__title">
          {t('home.featuredPieces')}
        </h2>
        <ul className="fp__squares">
          {pieces.map((p) => (
            <li key={p.id}>
              <ProductLink handle={p.handle} className="fp__square grain">
                {p.images.nodes[0] && (
                  <Image
                    data={p.images.nodes[0]}
                    alt=""
                    sizes="12rem"
                    loading="lazy"
                    aspectRatio="1/1"
                  />
                )}
                <span className="sr-only">{p.title}</span>
              </ProductLink>
            </li>
          ))}
        </ul>
        <Link
          to={
            collectionHandle
              ? `${to('/products')}?collection=${collectionHandle}`
              : to('/products')
          }
          className="button fp__cta"
          viewTransition
        >
          {t('gazette.more')}
        </Link>
      </div>

      <div className="fp__flow">
        {pieces.map((p, i) => {
          const side = i === 0 ? 'left' : 'right';
          const [, img2, img3] = p.images.nodes;
          const bespoke = p.bespoke?.value === 'true';
          return (
            <article
              key={p.id}
              className={`fp__piece fp__piece--${side}`}
              aria-labelledby={`fp-piece-${i}`}
            >
              <Drift speed={-8} className="fp__text">
                <p className="fp__kicker">
                  {[p.productType, bespoke ? t('product.bespoke') : null]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <h3 id={`fp-piece-${i}`} className="fp__name">
                  <ProductLink handle={p.handle}>{p.title}</ProductLink>
                </h3>
                <p className="fp__desc">{summary(p.description)}</p>
                <p className="fp__price">
                  {bespoke ? (
                    t('product.bespoke')
                  ) : (
                    <Money
                      data={p.priceRange.minVariantPrice}
                      as="span"
                      withoutTrailingZeros
                    />
                  )}
                </p>
              </Drift>
              {img2 && (
                <Drift speed={14} className="fp__photo fp__photo--lg grain">
                  <Image
                    data={img2}
                    alt=""
                    sizes="(min-width: 48em) 26vw, 60vw"
                    loading="lazy"
                  />
                </Drift>
              )}
              {img3 && (
                <Drift speed={22} className="fp__photo fp__photo--sm grain">
                  <Image
                    data={img3}
                    alt=""
                    sizes="(min-width: 48em) 16vw, 40vw"
                    loading="lazy"
                  />
                </Drift>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------------
 * 3. Made to measure: image | text | image (images span the column height).
 *    Phone: one small centred image with the text below. Pins and buttons
 *    float on top of everything.
 * ------------------------------------------------------------------------- */
function MadeToMeasure({product}: {product: ProductCardFragment | null}) {
  const t = useT();
  const to = useLocalePath();
  const [left, right] = product?.images.nodes ?? [];
  const steps = [
    'mtmSection.step1',
    'mtmSection.step2',
    'mtmSection.step3',
    'mtmSection.step4',
  ] as const;

  return (
    <section className="tri" aria-labelledby="bespoke-title">
      <FloatingPins className="tri__pins" />
      <FloatingButtons className="tri__buttons" />

      {left && (
        <div className="tri__img tri__img--left grain">
          <Image
            data={left}
            alt=""
            sizes="(min-width: 56em) 30vw, 40vw"
            loading="lazy"
          />
        </div>
      )}

      <Reveal className="tri__text">
        <p className="spread__kicker">{t('mtmSection.eyebrow')}</p>
        <h2 id="bespoke-title" className="tri__title">
          <span className="tri__title-sm">{t('mtmSection.titleSmall')}</span>
          <span className="tri__title-lg">{t('mtmSection.titleLarge')}</span>
        </h2>
        <p className="tri__lede">{t('mtmSection.body')}</p>
        <ol className="tri__steps">
          {steps.map((key, i) => (
            <li key={key}>
              <span className="tri__n" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span>{t(key)}</span>
            </li>
          ))}
        </ol>
        <Link
          to={`${to('/products')}?collection=made-to-measure`}
          className="button"
          viewTransition
        >
          {t('mtmSection.cta')}
        </Link>
      </Reveal>

      {right && (
        <div className="tri__img tri__img--right grain">
          <Image data={right} alt="" sizes="30vw" loading="lazy" />
        </div>
      )}
    </section>
  );
}

const FEATURED_PIECE_FRAGMENT = `#graphql
  fragment FeaturedPiece on Product {
    id
    handle
    title
    productType
    description
    bespoke: metafield(namespace: "custom", key: "bespoke") { value }
    priceRange {
      minVariantPrice { amount currencyCode }
    }
    images(first: 3) {
      nodes { id url altText width height }
    }
  }
` as const;

const CAMPAIGN_FRAGMENT = `#graphql
  fragment CampaignFields on Metaobject {
    title: field(key: "title") { value }
    cta: field(key: "cta_label") { value }
    featured: field(key: "featured") { value }
    video: field(key: "video") { reference { ...VideoMedia } }
    videoSecondary: field(key: "video_secondary") { reference { ...VideoMedia } }
    poster: field(key: "poster") {
      reference {
        ... on MediaImage {
          image { url altText width height }
        }
      }
    }
    collection: field(key: "collection") {
      reference {
        ... on Collection {
          handle
          title
          videos: metafield(namespace: "custom", key: "promo_videos") {
            references(first: 3) {
              nodes { ...VideoMedia }
            }
          }
        }
      }
    }
  }
` as const;

const HOME_QUERY = `#graphql
  query Home($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    campaigns: metaobjects(type: "campaign", first: 20, sortKey: "updated_at", reverse: true) {
      nodes { ...CampaignFields }
    }
    feed: metaobject(handle: {type: "product_feed", handle: "main"}) {
      campaign: field(key: "campaign") {
        reference {
          ... on Metaobject { ...CampaignFields }
        }
      }
      pieces: field(key: "featured_pieces") {
        references(first: 2) {
          nodes { ...FeaturedPiece }
        }
      }
      featuredVideo: field(key: "featured_video") {
        reference { ...VideoMedia }
      }
    }
    products(first: 8, sortKey: CREATED_AT, reverse: true) {
      nodes { ...ProductCard }
    }
  }
  ${CAMPAIGN_FRAGMENT}
  ${FEATURED_PIECE_FRAGMENT}
  ${PRODUCT_CARD_FRAGMENT}
  ${VIDEO_FRAGMENT}
` as const;
