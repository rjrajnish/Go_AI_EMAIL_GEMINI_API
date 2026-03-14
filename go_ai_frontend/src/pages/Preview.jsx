import React from "react";

export default function Preview({ output = "Subject: Sample\n\nHello" }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Email Preview</h1>
      <div className="card">
        <pre className="whitespace-pre-wrap">{output}</pre>
        <div className="mt-4 flex gap-2">
          <button className="px-3 py-1 border rounded" onClick={() => navigator.clipboard.writeText(output)}>
            Copy
          </button>
          <button className="px-3 py-1 border rounded" type="button">
            Download
          </button>
        </div>
      </div>
    </div>
  );
}
