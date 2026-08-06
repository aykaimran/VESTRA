/**
 * The photo strip for one variant: the images it already has, then a tile that
 * takes a new one.
 *
 */
import { useRef, useState } from "react";
import { uploadVariantImage } from "../../api/admin";

const POSITIONS = [0, 1, 2, 3, 4];
const ACCEPT = "image/jpeg,image/png,image/webp,image/svg+xml";

const SLOT = "relative h-24 w-20 shrink-0 overflow-hidden rounded-lg";

export default function VariantPhotos({ variant, label, onImageAdded }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [previewImage, setPreviewImage] = useState(null);
  const full = variant.images.length >= POSITIONS.length;

  const upload = async (file) => {
    if (!file || full || uploading) return;

    setUploading(true);
    setError("");
    try {
      const image = await uploadVariantImage({
        variantId: variant.id,
        file,
      });
      onImageAdded(image);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const ordered = [...variant.images];
  const rest = full ? 0 : POSITIONS.length - ordered.length - 1;

  return (
    <div>
      <div className="flex flex-wrap items-start gap-2">
        {ordered.map((image, index) => (
          <div
            key={image.id}
            className={`${SLOT} border border-white/10 bg-ink/60`}
          >
            <img
              src={image.url}
              alt=""
              crossOrigin="anonymous"
              className="h-full w-full object-cover cursor-zoom-in hover:opacity-90"
              onClick={() => setPreviewImage(image.url)}
            />
            {index === 0 && (
              <span className="absolute inset-x-0 bottom-0 bg-ink/80 py-0.5 text-center text-[0.55rem] uppercase tracking-[0.1em] text-cream">
                Cover
              </span>
            )}
          </div>
        ))}

        {!full && (
          <>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                upload(event.dataTransfer.files[0]);
              }}
              disabled={uploading}
              className={`${SLOT} flex flex-col items-center justify-center gap-1 border border-dashed transition-colors ${
                dragging
                  ? "border-sand bg-sand/10 text-cream"
                  : "border-white/20 text-mist/70 hover:border-cream/40 hover:bg-white/5 hover:text-cream"
              } disabled:opacity-50`}
            >
              {uploading ? (
                <span className="text-[0.6rem] font-light tracking-wide">
                  Uploading…
                </span>
              ) : (
                <>
                  <span className="text-lg leading-none">+</span>
                  <span className="px-1 text-center text-[0.55rem] uppercase tracking-[0.1em]">
                    {ordered.length === 0 ? "Cover photo" : "Add photo"}
                  </span>
                </>
              )}
            </button>

            {Array.from({ length: rest }, (_, index) => (
              <div
                key={index}
                aria-hidden="true"
                className={`${SLOT} border border-dashed border-white/[0.07]`}
              />
            ))}
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          onChange={(event) => upload(event.target.files[0] ?? null)}
          aria-label={`Add a photo to ${label}`}
          className="hidden"
        />
      </div>

      <p className="mt-2 text-xs font-light text-mist/50 tabular-nums">
        {full
          ? "All five photo slots are full."
          : `${ordered.length} of 5 photos · drop a file on the tile or click it`}
      </p>

      {error && (
        <p role="alert" className="mt-1.5 text-xs font-light text-red-400">
          {error}
        </p>
      )}

      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm cursor-zoom-out animate-fade-in"
        >
          <img
            src={previewImage}
            alt="Preview"
            crossOrigin="anonymous"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl transition-transform duration-200 transform scale-100 hover:scale-105"
          />
        </div>
      )}
    </div>
  );
}
