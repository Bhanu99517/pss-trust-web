import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, ImageOff, Maximize2, X } from 'lucide-react';
import { Link } from 'react-router-dom';

type GalleryPhoto = {
  url: string;
  alt: string;
};

// Preserve the original 33 public gallery photographs in their original order.
// The six named activities match the descriptions used in the original Home page.
// Remaining photographs have neutral alt text until their exact subjects are confirmed.
// The gallery photographs are not included in the project's public/ folder.
const images: GalleryPhoto[] = [
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/ce5e6912-56eb-4899-9d38-356b63c02685.jpeg",
    "alt": "PSS Trust activity photograph 1"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/aff82b67-7639-4645-833e-b9d51e5441e6.jpg",
    "alt": "PSS Trust student assembly"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/9015272e-26b9-46f8-ad31-b931f292a3d1.jpg",
    "alt": "PSS Trust classroom activity"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/36fd1bc9-9df7-43ec-8686-90df6c5d31dc.jpg",
    "alt": "PSS Trust distribution camp"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/93220445-fe4a-42c6-9cac-08abeb372b38.jpg",
    "alt": "PSS Trust science laboratory"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/3e5bcc9c-59e6-44eb-9016-076f7cbfadfd.jpg",
    "alt": "PSS Trust student achievement"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/739400e4-e418-4e8a-9c42-cddfa08d7544.jpg",
    "alt": "PSS Trust educational seminar"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/855f571e-bf2a-49af-8489-ecd2a9620a83.jpeg",
    "alt": "PSS Trust activity photograph 8"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/c69529a8-311a-419f-adeb-df9cd3af9438.jpg",
    "alt": "PSS Trust activity photograph 9"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/1ad28687-e12b-4c93-92ea-471e5a0a5eea.jpg",
    "alt": "PSS Trust activity photograph 10"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/a7aad6d0-99e3-4bba-bd7d-079d8ca44759.jpg",
    "alt": "PSS Trust activity photograph 11"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/b266f044-4c1c-4f3b-823f-f9cea6aaabf0.jpg",
    "alt": "PSS Trust activity photograph 12"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/deee7881-f390-43b3-9c48-2289be3d1067.jpg",
    "alt": "PSS Trust activity photograph 13"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/269bea2b-93f7-433f-9e30-2f13f923c179.jpg",
    "alt": "PSS Trust activity photograph 14"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/6e40a619-8b3a-47a5-a418-3a089321fdbe.jpg",
    "alt": "PSS Trust activity photograph 15"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/56a3bbfc-333d-447b-930c-772395f60a4f.jpg",
    "alt": "PSS Trust activity photograph 16"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/1b98bad8-6919-4bda-bd84-d618ac5b59b5.jpg",
    "alt": "PSS Trust activity photograph 17"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/05f365dd-b90a-4695-bf65-23c1d90c535a.jpg",
    "alt": "PSS Trust activity photograph 18"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/2a1ba494-c713-4c53-b762-a49c12092de9.jpg",
    "alt": "PSS Trust activity photograph 19"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/fb0bcef2-81a3-449f-9c3f-fc65c2ca2a4c.jpg",
    "alt": "PSS Trust activity photograph 20"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/8e64ce0b-a89b-496a-bddf-4a358a89a962.jpg",
    "alt": "PSS Trust activity photograph 21"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/1a1e03a0-2967-46b5-89ae-10dcd796aa1e.jpg",
    "alt": "PSS Trust activity photograph 22"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/f101dc7a-f22c-4a8b-b455-75bc633e676b.jpg",
    "alt": "PSS Trust activity photograph 23"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/0c9a2501-4f02-455e-b622-4e78b22064a5.jpg",
    "alt": "PSS Trust activity photograph 24"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/da27a9a3-4a74-4654-846e-bc73d8942e11.jpg",
    "alt": "PSS Trust activity photograph 25"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/57a8bd18-ca38-40ca-a16d-057981b54064.jpg",
    "alt": "PSS Trust activity photograph 26"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/02dd4002-b2f6-4351-8162-272e904f32f7.jpg",
    "alt": "PSS Trust activity photograph 27"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/e374ed58-81a8-45ac-ad7e-453f09ace2ab.jpg",
    "alt": "PSS Trust activity photograph 28"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/76199a7d-ee77-4da8-8c15-0e8fbca6edc9.jpg",
    "alt": "PSS Trust activity photograph 29"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/bcae1156-b60a-49d8-ade8-480babbc0c30.jpg",
    "alt": "PSS Trust activity photograph 30"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/c49da551-52b4-43a0-857c-634310904541.jpg",
    "alt": "PSS Trust activity photograph 31"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/59b362e2-a3c9-4fe8-a389-8d76018d85d5.webp",
    "alt": "PSS Trust activity photograph 32"
  },
  {
    "url": "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/94a3be94-860f-4fee-80e1-47708d0fbbd9.jpg",
    "alt": "PSS Trust activity photograph 33"
  }
];

type PhotoProps = {
  photo: GalleryPhoto;
  className: string;
  priority?: boolean;
};

function Photo({ photo, className, priority = false }: PhotoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={photo.alt + ' — image unavailable'}
        className={className + ' flex flex-col items-center justify-center gap-2 bg-slate-100 text-slate-500 px-4 py-6 text-center'}
      >
        <ImageOff aria-hidden="true" className="w-8 h-8" />
        <span className="text-sm font-medium">Photo unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={photo.url}
      alt={photo.alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}

// Page-level SEO is already managed by App.tsx and the Vite SEO plugin.
export default function Gallery() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const isOpen = selectedIndex !== null;
  const selectedPhoto = selectedIndex === null ? null : images[selectedIndex];

  const openPhoto = (index: number, trigger: HTMLButtonElement) => {
    openerRef.current = trigger;
    setSelectedIndex(index);
  };

  const closePhoto = () => {
    setSelectedIndex(null);
  };

  const nextPhoto = () => {
    setSelectedIndex((index) => index === null ? null : (index + 1) % images.length);
  };

  const previousPhoto = () => {
    setSelectedIndex((index) =>
      index === null ? null : (index - 1 + images.length) % images.length,
    );
  };

  // Native modal dialog provides keyboard focus containment and makes the
  // background inert. Keep body scroll and the triggering button's focus intact.
  useEffect(() => {
    if (!isOpen) return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) dialog.showModal();
    closeButtonRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();

      const opener = openerRef.current;
      if (opener?.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  function handlePreviewKeyDown(event: React.KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      previousPhoto();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      nextPhoto();
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 sm:py-16 lg:py-24 px-5 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-10 lg:mb-14">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 mb-4 tracking-tight">
            PSS Trust Photo Gallery
          </h1>

          <p className="text-sm sm:text-base lg:text-lg text-slate-600 leading-relaxed max-w-3xl mx-auto">
            Explore photographs from Potukuchi Somasundara Social Welfare
            &amp; Charitable Trust (PSS Trust), documenting the trust’s
            educational activities, student achievements, academic support
            and community welfare programs in Hyderabad, Telangana.
          </p>

          <p className="mt-4 text-sm text-slate-500">
            Select any photograph to view it in full size.
          </p>
        </header>

        {/* All image elements exist in the DOM immediately. Native lazy loading
            controls network requests without artificial loading delays. */}
        <section aria-labelledby="gallery-heading">
          <h2
            id="gallery-heading"
            className="text-xl sm:text-2xl font-semibold text-slate-900 mb-5"
          >
            Photos of PSS Trust Activities
          </h2>

          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-8 list-none p-0">
            {images.map((photo, index) => (
              <li key={photo.url} className="min-w-0">
                <button
                  type="button"
                  aria-label={'View ' + photo.alt + ' in full size'}
                  onClick={(event) => openPhoto(index, event.currentTarget)}
                  className="group relative block w-full bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 hover:shadow-lg motion-safe:transition-shadow"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                    <Photo
                      photo={photo}
                      priority={index === 0}
                      className="w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.025]"
                    />
                  </div>

                  <span
                    aria-hidden="true"
                    className="absolute top-3 right-3 flex items-center justify-center rounded-full bg-slate-900/65 text-white p-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100 motion-safe:transition-opacity"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* Public links help readers explore the educational context of the gallery. */}
        <section
          aria-labelledby="gallery-context-heading"
          className="mt-12 lg:mt-16 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:p-10"
        >
          <h2
            id="gallery-context-heading"
            className="text-xl sm:text-2xl lg:text-3xl font-bold text-teal-900 mb-3"
          >
            Discover the Work Behind These Photographs
          </h2>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
            Learn about PSS Trust’s student welfare services and the
            educational journeys of its students and alumni.
          </p>

          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-4">
            <Link
              to="/our-impact"
              className="inline-flex items-center gap-2 font-semibold text-teal-700 hover:text-teal-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
            >
              Explore Our Impact
              <ArrowRight aria-hidden="true" className="w-4 h-4 shrink-0" />
            </Link>

            <Link
              to="/success-stories"
              className="inline-flex items-center gap-2 font-semibold text-teal-700 hover:text-teal-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
            >
              Read Student Success Stories
              <ArrowRight aria-hidden="true" className="w-4 h-4 shrink-0" />
            </Link>
          </div>
        </section>
      </div>

      {/* Accessible, full-screen photo preview. */}
      <dialog
        ref={dialogRef}
        aria-label="PSS Trust gallery photo preview"
        onCancel={(event) => {
          event.preventDefault();
          closePhoto();
        }}
        onKeyDown={handlePreviewKeyDown}
        onClick={(event) => {
          if (event.target === event.currentTarget) closePhoto();
        }}
        className="fixed inset-0 m-0 w-full h-[100dvh] max-w-none max-h-none border-0 bg-slate-900/95 text-white p-0 overflow-hidden backdrop:bg-slate-900/90"
      >
        {selectedPhoto && selectedIndex !== null && (
          <div
            className="relative w-full h-full flex flex-col items-center justify-center px-12 sm:px-16 lg:px-24 pt-16 pb-20 sm:pb-16"
            onClick={(event) => {
              if (event.target === event.currentTarget) closePhoto();
            }}
          >
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="Close photo preview"
              onClick={closePhoto}
              className="absolute top-3 right-3 sm:top-5 sm:right-5 z-10 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <X className="w-6 h-6 sm:w-8 sm:h-8" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Previous photograph"
              onClick={previousPhoto}
              className="absolute left-2 sm:left-4 lg:left-8 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <ChevronLeft className="w-6 h-6 sm:w-8 sm:h-8" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Next photograph"
              onClick={nextPhoto}
              className="absolute right-2 sm:right-4 lg:right-8 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <ChevronRight className="w-6 h-6 sm:w-8 sm:h-8" aria-hidden="true" />
            </button>

            <figure className="w-full max-w-6xl max-h-full flex flex-col items-center justify-center min-h-0">
              <div className="flex items-center justify-center w-full min-h-0 flex-1">
                <Photo
                  key={selectedPhoto.url}
                  photo={selectedPhoto}
                  priority
                  className="block max-w-full max-h-[calc(100dvh_-_10rem)] h-auto w-auto rounded-xl object-contain shadow-xl"
                />
              </div>

              <figcaption
                aria-live="polite"
                className="mt-4 text-center text-white/90 text-sm sm:text-base shrink-0 max-w-full"
              >
                <p>{selectedPhoto.alt}</p>
                <p className="mt-1 text-xs sm:text-sm text-white/70">
                  Photo {selectedIndex + 1} of {images.length}
                </p>
              </figcaption>
            </figure>
          </div>
        )}
      </dialog>
    </div>
  );
}
