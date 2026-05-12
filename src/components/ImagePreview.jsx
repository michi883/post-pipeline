export default function ImagePreview({ base64, mimeType }) {
  return (
    <div className="flex justify-center">
      <img
        src={`data:${mimeType};base64,${base64}`}
        alt="Generated Instagram post"
        className="w-full max-w-md rounded-lg"
      />
    </div>
  );
}
