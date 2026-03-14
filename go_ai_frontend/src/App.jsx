import React, { useEffect, useState } from "react";
import axios from "axios";

const goApiBase = (import.meta.env.VITE_GO_API_URL || "http://localhost:8081").replace(/\/$/, "");

const defaultTemplate = {
  templateId: "welcome-email",
  category: "onboarding",
  title: "Welcome Email",
  draft:
    "Hello {{name}}, welcome to {{company}}. We are excited to have you join us as {{role}} starting on {{startDate}}.",
  vars: ["name", "company", "role", "startDate"],
};

const defaultVariables = {
  name: "Rahul",
  company: "Acme Corp",
  role: "Software Engineer",
  startDate: "April 1, 2026",
};

const workspaceNotes = [
  "Store reusable template structures once, then generate many polished variations.",
  "Keep variables as clean JSON so Gemini can personalize every email consistently.",
  "Use the output panel as your final review surface before copying the draft.",
];

function parseVars(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function coerceTemplates(items) {
  return Array.isArray(items) ? items : [];
}

export default function App() {
  const [templates, setTemplates] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState("");
  const [templateForm, setTemplateForm] = useState({
    templateId: defaultTemplate.templateId,
    category: defaultTemplate.category,
    title: defaultTemplate.title,
    draft: defaultTemplate.draft,
    varsText: defaultTemplate.vars.join(", "),
  });
  const [generateForm, setGenerateForm] = useState({
    templateId: defaultTemplate.templateId,
    variablesJson: JSON.stringify(defaultVariables, null, 2),
    systemInstruction: "Write a complete friendly professional email.",
    temperature: "0.7",
    maxOutputTokens: "600",
  });
  const [generatedEmail, setGeneratedEmail] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState({
    templates: false,
    saveTemplate: false,
    generate: false,
    deleteTemplate: "",
  });

  async function loadTemplates() {
    setLoading((prev) => ({ ...prev, templates: true }));
    try {
      const res = await axios.get(`${goApiBase}/api/v1/templates`);
      const nextTemplates = coerceTemplates(res.data);
      setTemplates(nextTemplates);
      if (nextTemplates.length > 0) {
        setGenerateForm((prev) => ({
          ...prev,
          templateId: prev.templateId || nextTemplates[0].templateId,
        }));
      }
    } catch (error) {
      setStatus({ type: "error", message: "Failed to load templates from the Go email service." });
    } finally {
      setLoading((prev) => ({ ...prev, templates: false }));
    }
  }

  useEffect(() => {
    loadTemplates();
  }, []);

  function resetTemplateForm() {
    setTemplateForm({
      templateId: defaultTemplate.templateId,
      category: defaultTemplate.category,
      title: defaultTemplate.title,
      draft: defaultTemplate.draft,
      varsText: defaultTemplate.vars.join(", "),
    });
    setIsEditing(false);
    setEditingTemplateId("");
  }

  function startEditingTemplate(template) {
    setTemplateForm({
      templateId: template.templateId,
      category: template.category,
      title: template.title,
      draft: template.draft,
      varsText: Array.isArray(template.vars) ? template.vars.join(", ") : "",
    });
    setGenerateForm((prev) => ({ ...prev, templateId: template.templateId }));
    setIsEditing(true);
    setEditingTemplateId(template.templateId);
    setStatus({ type: "", message: "" });
  }

  async function saveTemplate(event) {
    event.preventDefault();
    setLoading((prev) => ({ ...prev, saveTemplate: true }));
    setStatus({ type: "", message: "" });

    try {
      const payload = {
        templateId: templateForm.templateId,
        category: templateForm.category,
        title: templateForm.title,
        draft: templateForm.draft,
        vars: parseVars(templateForm.varsText),
      };

      if (isEditing) {
        await axios.put(`${goApiBase}/api/v1/templates/${editingTemplateId}`, payload);
      } else {
        await axios.post(`${goApiBase}/api/v1/templates`, payload);
      }

      await loadTemplates();
      setGenerateForm((prev) => ({ ...prev, templateId: templateForm.templateId }));
      setStatus({
        type: "success",
        message: isEditing ? "Template updated successfully." : "Template saved to the Go service.",
      });
      if (!isEditing) {
        resetTemplateForm();
      } else {
        setEditingTemplateId(templateForm.templateId);
      }
    } catch (error) {
      setStatus({
        type: "error",
        message: error.response?.data?.msg || "Failed to save template.",
      });
    } finally {
      setLoading((prev) => ({ ...prev, saveTemplate: false }));
    }
  }

  async function deleteTemplate(templateId) {
    setLoading((prev) => ({ ...prev, deleteTemplate: templateId }));
    setStatus({ type: "", message: "" });

    try {
      await axios.delete(`${goApiBase}/api/v1/templates/${templateId}`);
      await loadTemplates();

      if (editingTemplateId === templateId) {
        resetTemplateForm();
      }

      setGenerateForm((prev) => ({
        ...prev,
        templateId: prev.templateId === templateId ? "" : prev.templateId,
      }));
      setStatus({ type: "success", message: "Template deleted successfully." });
    } catch (error) {
      setStatus({
        type: "error",
        message: error.response?.data?.msg || "Failed to delete template.",
      });
    } finally {
      setLoading((prev) => ({ ...prev, deleteTemplate: "" }));
    }
  }

  async function generateEmail(event) {
    event?.preventDefault();
    setLoading((prev) => ({ ...prev, generate: true }));
    setStatus({ type: "", message: "" });

    try {
      const variables = JSON.parse(generateForm.variablesJson || "{}");
      const payload = {
        templateId: generateForm.templateId,
        variables,
        options: {
          systemInstruction: generateForm.systemInstruction,
          temperature: Number(generateForm.temperature),
          maxOutputTokens: Number(generateForm.maxOutputTokens),
        },
      };

      const res = await axios.post(`${goApiBase}/api/v1/generate`, payload);
      setGeneratedEmail(res.data?.output || "");
      setStatus({ type: "success", message: "Email generated successfully." });
    } catch (error) {
      const message =
        error instanceof SyntaxError
          ? "Variables JSON is invalid."
          : error.response?.data?.msg || "Failed to generate email.";
      setStatus({ type: "error", message });
    } finally {
      setLoading((prev) => ({ ...prev, generate: false }));
    }
  }

  async function copyGeneratedEmail() {
    if (!generatedEmail) {
      return;
    }

    await navigator.clipboard.writeText(generatedEmail);
    setStatus({ type: "success", message: "Generated email copied to clipboard." });
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="hero">
        <div className="hero-copy-block">
          <div className="hero-kicker-row">
            <span className="eyebrow">Go + Gemini Email Studio</span>
            <span className="hero-chip">Responsive workspace</span>
          </div>
          <h1>Design reusable email flows and generate polished drafts in one calm workspace.</h1>
          <p className="hero-copy">
            Manage templates, tune generation settings, and review final copy from your Go Gemini
            service with a cleaner, more focused authoring experience.
          </p>

          <div className="hero-actions">
            <button className="primary-button" onClick={generateEmail} type="button">
              Quick Generate
            </button>
            <button className="ghost-button" onClick={loadTemplates} disabled={loading.templates}>
              {loading.templates ? "Refreshing..." : "Refresh Templates"}
            </button>
          </div>

          <div className="hero-stats">
            <article className="stat-card stat-card-spotlight">
              <span className="stat-label">Connected Go API</span>
              <strong>{goApiBase}</strong>
              <p>Primary source for templates and Gemini-powered generation.</p>
            </article>
            <article className="stat-card">
              <span className="stat-label">Saved Templates</span>
              <strong>{templates.length}</strong>
              <p>Reusable structures ready for onboarding, outreach, and campaigns.</p>
            </article>
            <article className="stat-card">
              <span className="stat-label">Output Status</span>
              <strong>{generatedEmail ? "Draft ready" : "Waiting"}</strong>
              <p>{generatedEmail ? "Review or copy the latest generated email." : "Generate to preview your next email draft."}</p>
            </article>
          </div>
        </div>

        <aside className="hero-sidecard">
          <div className="hero-sidecard-top">
            <p className="mini-label">Workspace Notes</p>
            <h2>Built for fast email production</h2>
          </div>
          <div className="note-list">
            {workspaceNotes.map((note) => (
              <article className="note-card" key={note}>
                <span className="note-index" />
                <p>{note}</p>
              </article>
            ))}
          </div>
        </aside>
      </header>

      {status.message ? (
        <div className={`banner ${status.type === "error" ? "banner-error" : "banner-success"}`}>
          {status.message}
        </div>
      ) : null}

      <main className="workspace-grid">
        <section className="panel panel-editor">
          <div className="panel-header">
            <div>
              <p className="mini-label">Template Builder</p>
              <h2>{isEditing ? "Update an existing template" : "Structure the source email once"}</h2>
              <p>
                {isEditing
                  ? "Edit the selected template, then save changes back to the Go service."
                  : "Create reusable templates with clear variable placeholders for Gemini."}
              </p>
            </div>
            {isEditing ? (
              <button className="ghost-button" type="button" onClick={resetTemplateForm}>
                Cancel Edit
              </button>
            ) : null}
          </div>

          <form className="form-grid" onSubmit={saveTemplate}>
            <label>
              Template ID
              <input
                value={templateForm.templateId}
                onChange={(event) =>
                  setTemplateForm((prev) => ({ ...prev, templateId: event.target.value }))
                }
                disabled={isEditing}
                required
              />
            </label>
            <label>
              Category
              <input
                value={templateForm.category}
                onChange={(event) =>
                  setTemplateForm((prev) => ({ ...prev, category: event.target.value }))
                }
                required
              />
            </label>
            <label className="full-width">
              Title
              <input
                value={templateForm.title}
                onChange={(event) =>
                  setTemplateForm((prev) => ({ ...prev, title: event.target.value }))
                }
                required
              />
            </label>
            <label className="full-width">
              Variables
              <input
                value={templateForm.varsText}
                onChange={(event) =>
                  setTemplateForm((prev) => ({ ...prev, varsText: event.target.value }))
                }
                placeholder="name, company, role"
              />
            </label>
            <label className="full-width">
              Draft
              <textarea
                rows="8"
                value={templateForm.draft}
                onChange={(event) =>
                  setTemplateForm((prev) => ({ ...prev, draft: event.target.value }))
                }
                required
              />
            </label>
            <button className="primary-button full-width" disabled={loading.saveTemplate}>
              {loading.saveTemplate ? "Saving..." : isEditing ? "Update Template" : "Save Template"}
            </button>
          </form>
        </section>

        <section className="panel panel-library">
          <div className="panel-header">
            <div>
              <p className="mini-label">Template Library</p>
              
              <p> Switch contexts quickly Browse saved templates and drop any of them into the generator.</p>
            </div>
            <button className="  secondary-button" onClick={loadTemplates} disabled={loading.templates}>
              {loading.templates ? "Refreshing..." : "Reload"}
            </button>
          </div>

          <div className="list list-scroll">
            {templates.length === 0 ? (
              <p className="empty-state">No templates loaded yet.</p>
            ) : (
              templates.map((template) => (
                <article className="list-item" key={template.templateId}>
                  <div className="list-copy">
                    <strong>{template.title}</strong>
                    <p>{template.category}</p>
                    <span className="list-badge">{template.templateId}</span>
                  </div>
                  <div className="list-actions">
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={() =>
                        setGenerateForm((prev) => ({ ...prev, templateId: template.templateId }))
                      }
                    >
                      Use
                    </button>
                    <button
                      className="ghost-button"
                      type="button"
                      onClick={() => startEditingTemplate(template)}
                    >
                      Edit
                    </button>
                    <button
                      className="danger-button"
                      type="button"
                      onClick={() => deleteTemplate(template.templateId)}
                      disabled={loading.deleteTemplate === template.templateId}
                    >
                      {loading.deleteTemplate === template.templateId ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        <section className="panel panel-generator">
          <div className="panel-header">
            <div>
              <p className="mini-label">Generation Controls</p>
              <h2>Guide the final draft</h2>
              <p>Choose the template, adjust settings, and send variables to Gemini.</p>
            </div>
          </div>

          <form className="form-grid" onSubmit={generateEmail}>
            <label>
              Template
              <select
                value={generateForm.templateId}
                onChange={(event) =>
                  setGenerateForm((prev) => ({ ...prev, templateId: event.target.value }))
                }
              >
                <option value="">Select a template</option>
                {templates.map((template) => (
                  <option key={template.templateId} value={template.templateId}>
                    {template.title} ({template.templateId})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Temperature
              <input
                type="number"
                step="0.1"
                value={generateForm.temperature}
                onChange={(event) =>
                  setGenerateForm((prev) => ({ ...prev, temperature: event.target.value }))
                }
              />
            </label>
            <label>
              Max Output Tokens
              <input
                type="number"
                min="1"
                value={generateForm.maxOutputTokens}
                onChange={(event) =>
                  setGenerateForm((prev) => ({ ...prev, maxOutputTokens: event.target.value }))
                }
              />
            </label>
            <label className="full-width">
              System Instruction
              <input
                value={generateForm.systemInstruction}
                onChange={(event) =>
                  setGenerateForm((prev) => ({
                    ...prev,
                    systemInstruction: event.target.value,
                  }))
                }
              />
            </label>
            <label className="full-width">
              Variables JSON
              <textarea
                rows="10"
                value={generateForm.variablesJson}
                onChange={(event) =>
                  setGenerateForm((prev) => ({ ...prev, variablesJson: event.target.value }))
                }
              />
            </label>
            <button className="primary-button full-width" disabled={loading.generate}>
              {loading.generate ? "Generating..." : "Generate Email"}
            </button>
          </form>
        </section>

        <section className="panel panel-output">
          <div className="panel-header">
            <div>
              <p className="mini-label">Output Review</p>
              <h2>Read the final email before you ship it</h2>
              <p>Use this surface as your final quality check before copying the draft.</p>
            </div>
            <button className="ghost-button" onClick={copyGeneratedEmail} disabled={!generatedEmail}>
              Copy Output
            </button>
          </div>

          <div className="output-panel">
            <pre>{generatedEmail || "No email generated yet."}</pre>
          </div>
        </section>
      </main>
    </div>
  );
}
