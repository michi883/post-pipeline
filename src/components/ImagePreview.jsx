export default function ImagePreview({ base64, mimeType, image, alt = "Generated Instagram post" }) {
  const imageBase64 = image?.base64 ?? base64;
  const imageMimeType = image?.mimeType ?? mimeType;
  const src = image?.finalCompositedJpegUrl || image?.url || `data:${imageMimeType};base64,${imageBase64}`;

  return (
    <div className="flex justify-center">
      <img
        src={src}
        alt={alt}
        className="w-full max-w-md rounded-lg"
      />
    </div>
  );
}
