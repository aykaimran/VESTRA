import { Fragment, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../layouts/AdminLayout";
import { toast } from "react-toastify";
import { importProducts } from "../../api/admin";

const REQUIRED_HEADERS = [
  "code",
  "name",
  "description",
  "category",
  "price",
  "tags",
  "size",
  "colour",
  "stockQuantity",
  "images",
];

const SAMPLE_CSV_CONTENT = `code,name,description,category,price,tags,size,colour,stockQuantity,images
PROD001,Product Name,Product Description,Category Name,99.99,New Arrival|Formal Fit,M,Blue,10,image1.jpg
PROD002,Another Product,Another Description,Category Name,149.99,Premium|Limited,L,Black,5,image1.jpg|image2.jpg`;

const StepIcon = ({ name }) => {
  const common = {
    fill: "none",
    viewBox: "0 0 24 24",
    stroke: "currentColor",
    strokeWidth: 1.5,
  };
  switch (name) {
    case "download":
      return (
        <svg {...common}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14"
          />
        </svg>
      );
    case "grid":
      return (
        <svg {...common}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 0h6v6h-6v-6z"
          />
        </svg>
      );
    case "image":
      return (
        <svg {...common}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 5h16v14H4V5zm0 12l5-5 3 3 4-4 4 4M9 9a1 1 0 100-2 1 1 0 000 2z"
          />
        </svg>
      );
    case "upload":
      return (
        <svg {...common}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 21V9m0 0l-4 4m4-4l4 4M5 3h14"
          />
        </svg>
      );
    default:
      return null;
  }
};

const STEPS = [
  {
    icon: "download",
    title: "Download the template",
    body: "Grab the sample CSV to see the exact column structure expected.",
  },
  {
    icon: "grid",
    title: "Fill in your product data",
    body: "Add one row per variant, following the column reference.",
  },
  {
    icon: "image",
    title: "Zip your images",
    body: "Name each image exactly as it appears in the images column.",
  },
  {
    icon: "upload",
    title: "Upload & submit",
    body: "Attach both files below. We validate the CSV before you can import.",
  },
];

function DropZone({
  accept,
  file,
  isDragging,
  onDrag,
  onFile,
  onClear,
  accentIcon,
  accentClass,
  title,
  hint,
  formatSize,
}) {
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        onDrag(true);
      }}
      onDragLeave={() => onDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        onDrag(false);
        const dropped = e.dataTransfer.files?.[0];
        if (dropped) onFile(dropped);
      }}
      className={`relative flex h-full min-h-[60px] flex-col items-center justify-center rounded-xl border-2 border-dashed p-2.5 text-center transition-all ${
        file
          ? "border-emerald-400/30 bg-emerald-400/5"
          : isDragging
            ? "border-sand/50 bg-sand/5"
            : "border-white/10 hover:border-white/20"
      }`}
    >
      {file ? (
        <div className="flex w-full items-center gap-3 text-left">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-400/10">
            <svg
              className="h-4 w-4 text-emerald-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <p
              className="truncate text-sm font-light text-cream"
              title={file.name}
            >
              {file.name}
            </p>
            <p className="text-xs font-light text-mist/50">
              {formatSize(file)} · click or drop to replace
            </p>
          </div>
          {/* Clear button with higher z-index */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClear();
            }}
            className="relative z-20 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 text-mist/50 transition-all hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-400"
            aria-label="Clear file"
          >
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${accentClass}`}
          >
            {accentIcon}
          </div>
          <div className="text-left">
            <p className="text-sm font-light text-mist/70">{title}</p>
            <p className="mt-0.5 text-xs font-light text-mist/40">{hint}</p>
          </div>
        </div>
      )}

      {/* File input - stays at the bottom of the stack */}
      <input
        type="file"
        accept={accept}
        onChange={(e) => {
          const selected = e.target.files?.[0];
          if (selected) onFile(selected);
        }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  );
}

export default function AdminImportProducts() {
  const navigate = useNavigate();
  const [csvFile, setCsvFile] = useState(null);
  const [zipFile, setZipFile] = useState(null);
  const [csvDragging, setCsvDragging] = useState(false);
  const [zipDragging, setZipDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);
  const [importResult, setImportResult] = useState(null);

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "product_import_template.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    toast.info("Template downloaded!");
  };

  const validateCsv = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      let content = e.target.result;

      // Remove BOM if present
      if (content.charCodeAt(0) === 0xfeff) {
        content = content.slice(1);
      }

      const lines = content.split("\n").filter((line) => line.trim());

      // Check if file is empty
      if (lines.length === 0) {
        setValidationErrors(["CSV file is empty"]);
        return;
      }

      // Check if there's data (at least 1 row of data + header)
      if (lines.length < 2) {
        setValidationErrors(["CSV file has headers but no data rows"]);
        return;
      }

      if (lines.length > 101) {
        setValidationErrors(["CSV file has more than 100 rows"]);
        return;
      }

      // Parse headers
      const headers = lines[0]
        .split(",")
        .map((h) => {
          let cleaned = h.trim();
          if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
            cleaned = cleaned.slice(1, -1);
          }
          return cleaned.trim().toLowerCase();
        })
        .filter((h) => h.length > 0);

      console.log("Found headers:", headers);

      // Check for missing headers (case-insensitive)
      const missingHeaders = REQUIRED_HEADERS.filter(
        (h) => !headers.includes(h.toLowerCase()),
      );

      if (missingHeaders.length > 0) {
        setValidationErrors([
          `Missing required headers: ${missingHeaders.join(", ")}`,
          `Found headers: ${headers.join(", ")}`,
        ]);
        return;
      }

      // Check data rows (skip header)
      const dataRows = lines.slice(1);

      // Check if any data rows have content
      const hasData = dataRows.some((row) =>
        row.split(",").some((cell) => cell.trim().length > 0),
      );

      if (!hasData) {
        setValidationErrors(["CSV file has headers but no data rows"]);
        return;
      }

      setValidationErrors([]);
      toast.success("CSV validation passed!");
    };
    reader.readAsText(file);
  };

  const processCsvFile = (file) => {
    if (!file.name.endsWith(".csv")) {
      toast.error("Please upload a CSV file");
      return;
    }
    setCsvFile(file);
    validateCsv(file);
  };

  const processZipFile = (file) => {
    if (!file.name.endsWith(".zip")) {
      toast.error("Please upload a ZIP file");
      return;
    }
    setZipFile(file);
  };

  const handleSubmit = async () => {
    if (!csvFile) {
      toast.error("Please select a CSV file");
      return;
    }

    if (!zipFile) {
      toast.error("Please select a ZIP file with images");
      return;
    }

    if (validationErrors.length > 0) {
      toast.error("Please fix validation errors first");
      return;
    }

    setIsUploading(true);
    setImportResult(null);

    try {
      const formData = new FormData();
      formData.append("csv", csvFile);
      formData.append("zip", zipFile);

      const result = await importProducts(formData);
      setImportResult(result);

      // Clear the uploaded files after successful import
      setCsvFile(null);
      setZipFile(null);
      setValidationErrors([]);

      if (result.summary?.failedCount > 0) {
        toast.warning(
          `Import complete: ${result.summary.successCount} succeeded, ${result.summary.failedCount} failed.`,
        );
      } else {
        toast.success("Products imported successfully!");
      }
      // Stay on page so user can inspect and download the report
    } catch (error) {
      toast.error(error.message || "Failed to import products");
      if (error.response?.data) {
        setImportResult(error.response.data);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadReport = () => {
    if (
      !importResult ||
      !importResult.issues ||
      importResult.issues.length === 0
    ) {
      toast.info("No issues to report");
      return;
    }

    // Use headers from backend or fallback to default
    const headers = importResult.reportCsvHeaders || [
      "Original Row",
      "Code",
      "Status",
      "Errors / Warnings",
    ];

    // Generate CSV content
    let csv = headers.join(",") + "\n";

    importResult.issues.forEach((issue) => {
      const row = [
        issue.row,
        `"${issue.code || "N/A"}"`,
        `"${issue.status}"`,
        `"${(issue.details || "").replace(/"/g, '""')}"`,
      ];
      csv += row.join(",") + "\n";
    });

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `import_report_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    toast.info("Report CSV downloaded!");
  };

  const readyToSubmit =
    Boolean(csvFile) && Boolean(zipFile) && validationErrors.length === 0;

  // Separate issues into errors and warnings for display
  const errors =
    importResult?.issues?.filter((i) => i.status === "Failed") || [];
  const warnings =
    importResult?.issues?.filter((i) => i.status === "Succeeded") || [];

  return (
    <AdminLayout
      title="Import Products"
      subtitle="Bulk import products via CSV and images via ZIP."
      action={
        <button
          type="button"
          onClick={() => navigate("/admin/products")}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-2.5 text-sm font-medium tracking-wide text-mist transition-all hover:border-cream/40 hover:text-cream"
          aria-label="Back to products"
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
            />
          </svg>
          Back to products
        </button>
      }
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-2 px-4 py-2 sm:px-6 lg:px-8">
        {/* How it works */}
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 sm:p-6">
          <h2 className="text-lg font-semibold text-cream">How to import</h2>
          <div className="mt-6">
            <div className="grid grid-cols-4 gap-0">
              {STEPS.map((step, i) => (
                <div key={step.title} className="flex flex-col items-center">
                  <div className="relative flex w-full items-center justify-center">
                    {i < STEPS.length - 1 && (
                      <div className="absolute top-1/2 h-px -translate-y-1/2 bg-white/10 left-[calc(50%+20px)] right-[calc(-50%+20px)] sm:left-[calc(50%+32px)] sm:right-[calc(-50%+32px)]" />
                    )}

                    <span className="z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-amber-400/40 bg-white/[0.02] text-amber-300 sm:h-16 sm:w-16">
                      <span className="h-4 w-4 sm:h-6 sm:w-6">
                        <StepIcon name={step.icon} />
                      </span>
                    </span>
                  </div>

                  <p className="mt-2 text-center text-[11px] font-semibold text-cream sm:mt-3 sm:text-base">
                    {step.title}
                  </p>
                  <p className="mt-1 hidden text-center text-xs font-light leading-relaxed text-mist/50 sm:block">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Import requirements */}
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
          <h3 className="text-[0.6rem] font-semibold uppercase tracking-[0.15em] text-cream/70">
            Before you upload make sure that:
          </h3>
          <ul className="mt-3 space-y-2 text-sm font-light text-mist/70">
            <li className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-mist/40" />
              <span>
                The CSV file can't be empty, it needs a header row plus at least
                one product.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-mist/40" />
              <span>The CSV can't contain more than 100 rows.</span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-mist/40" />
              <span>
                The ZIP file can't be empty, it should include every image
                referenced in your CSV.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-mist/40" />
              <span>
                Column names need to match the template exactly.{" "}
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="font-medium text-amber-300 underline underline-offset-2 transition-colors hover:text-amber-200"
                >
                  Download the template
                </button>{" "}
                to see the correct format.
              </span>
            </li>
          </ul>
        </div>

        {/* Upload */}
        <div className="flex flex-col rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
          <h3 className="text-[0.6rem] font-semibold uppercase tracking-[0.15em] text-cream/70">
            Upload files
          </h3>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col">
              <label className="mb-1 block text-xs font-light text-cream">
                CSV file <span className="text-red-400">*</span>
              </label>
              <DropZone
                accept=".csv"
                file={csvFile}
                isDragging={csvDragging}
                onDrag={setCsvDragging}
                onFile={processCsvFile}
                onClear={() => {
                  setCsvFile(null);
                  setValidationErrors([]);
                }}
                accentClass="bg-sky-400/10"
                accentIcon={
                  <svg
                    className="h-3.5 w-3.5 text-sky-300"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                }
                title="Drop CSV here or click"
                hint="Max 100 rows"
                formatSize={(f) => `${(f.size / 1024).toFixed(1)} KB`}
              />
              {validationErrors.length > 0 && (
                <div className="mt-1 space-y-0.5">
                  {validationErrors.map((error, i) => (
                    <p
                      key={i}
                      className="text-[0.6rem] font-light text-red-400"
                    >
                      {error}
                    </p>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col">
              <label className="mb-1 block text-xs font-light text-cream">
                ZIP folder (images) <span className="text-red-400">*</span>
              </label>
              <DropZone
                accept=".zip"
                file={zipFile}
                isDragging={zipDragging}
                onDrag={setZipDragging}
                onFile={processZipFile}
                onClear={() => setZipFile(null)}
                accentClass="bg-violet-400/10"
                accentIcon={
                  <svg
                    className="h-3.5 w-3.5 text-violet-300"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10"
                    />
                  </svg>
                }
                title="Drop ZIP folder here or click"
                hint="Images matching CSV"
                formatSize={(f) => `${(f.size / 1024 / 1024).toFixed(1)} MB`}
              />
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!readyToSubmit || isUploading}
              className="flex-1 rounded-xl bg-cream px-4 py-2 text-xs font-medium text-ink transition-all hover:bg-sand disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUploading ? "Importing…" : "Import products"}
            </button>
          </div>

          {/* Import Results & Report Download Section */}
          {importResult && (
            <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-base font-medium text-cream">
                    Import Processing Report
                  </h3>
                  <p className="mt-0.5 text-xs font-light text-mist/60">
                    Bulk import completed
                  </p>
                </div>

                {importResult.issues && importResult.issues.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDownloadReport}
                    className="flex items-center gap-2 rounded-xl border border-sand/40 bg-sand/20 px-4 py-2 text-sm font-medium text-sand transition-all hover:bg-sand/30 hover:text-cream"
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                      />
                    </svg>
                    Download Report CSV
                  </button>
                )}
              </div>

              {importResult.summary && (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-lg border border-white/10 bg-ink/40 p-2 text-center">
                    <p className="text-[0.6rem] uppercase tracking-wider text-mist/60">
                      Total Rows
                    </p>
                    <p className="mt-1 text-base font-semibold text-cream">
                      {importResult.summary.totalRows}
                    </p>
                  </div>
                  <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/5 p-2 text-center">
                    <p className="text-[0.6rem] uppercase tracking-wider text-emerald-300">
                      Successful
                    </p>
                    <p className="mt-1 text-base font-semibold text-emerald-400">
                      {importResult.summary.successCount}
                    </p>
                  </div>
                  <div className="rounded-lg border border-red-400/20 bg-red-400/5 p-2 text-center">
                    <p className="text-[0.6rem] uppercase tracking-wider text-red-300">
                      Failed Rows
                    </p>
                    <p className="mt-1 text-base font-semibold text-red-400">
                      {importResult.summary.failedCount}
                    </p>
                  </div>
                  <div className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-center">
                    <p className="text-[0.6rem] uppercase tracking-wider text-amber-300">
                      Warnings
                    </p>
                    <p className="mt-1 text-base font-semibold text-amber-400">
                      {importResult.summary.warningCount}
                    </p>
                  </div>
                </div>
              )}

              {/* Errors list */}
              {errors.length > 0 && (
                <div className="mt-4">
                  <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-red-400">
                    Failed Rows ({errors.length})
                  </h4>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 rounded-lg border border-red-400/20 bg-red-400/5 p-2 text-xs font-light">
                    {errors.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2 border-b border-white/5 pb-1.5 last:border-b-0"
                      >
                        <span className="shrink-0 font-mono text-red-300">
                          Row {item.row} ({item.code}):
                        </span>
                        <span className="text-mist/80">{item.details}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Warnings list */}
              {warnings.length > 0 && (
                <div className="mt-3">
                  <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Warnings ({warnings.length})
                  </h4>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-xs font-light">
                    {warnings.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2 border-b border-white/5 pb-1.5 last:border-b-0"
                      >
                        <span className="shrink-0 font-mono text-amber-300">
                          Row {item.row} ({item.code}):
                        </span>
                        <span className="text-mist/80">{item.details}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
