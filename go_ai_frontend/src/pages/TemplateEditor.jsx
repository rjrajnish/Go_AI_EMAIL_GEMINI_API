import React, { useState } from "react";

export default function TemplateEditor({ onGenerate }) {
  const [vars, setVars] = useState({ name: "Rajnish", company: "SoftSpark" });

  function handleGenerate() {
    if (onGenerate) {
      onGenerate("Subject: Welcome to SoftSpark!\n\nHi Rajnish,\n\nWelcome aboard.");
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Template Editor</h1>
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 card">
          <div className="space-y-3">
            {Object.keys(vars).map((key) => (
              <div key={key} className="flex items-center gap-3">
                <label className="w-40 text-sm text-slate-600">{key}</label>
                <input
                  value={vars[key]}
                  onChange={(event) => setVars({ ...vars, [key]: event.target.value })}
                  className="flex-1 p-2 border rounded"
                />
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="mb-3 font-medium">Options</div>
          <select className="w-full p-2 border rounded mb-3">
            <option>Professional</option>
            <option>Casual</option>
          </select>
          <button onClick={handleGenerate} className="w-full bg-indigo-600 text-white py-2 rounded">
            Generate
          </button>
        </div>
      </div>
    </div>
  );
}
