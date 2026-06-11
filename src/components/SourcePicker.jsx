'use client';

import { useEffect, useRef, useState } from 'react';

const allowedVideoExtensions = ['.mp4', '.webm', '.mov', '.3gp', '.mkv', '.avi'];
const allowedVideoMimeTypes = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/3gpp',
  'video/x-matroska',
  'video/x-msvideo',
];
const allowedVideoAccept = [...allowedVideoExtensions, ...allowedVideoMimeTypes].join(',');

const sourceOptions = [
  {
    value: 'documents',
    label: 'Upload Documents',
    typeLabel: 'Document',
    accept: '.pdf,.doc,.docx,.txt,.rtf,.xls,.xlsx,.ppt,.pptx',
    acceptedText: '.txt, .docx, .excel',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 text-emerald-500" fill="currentColor">
        <path d="M6 2h8l6 6v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
        <path d="M14 2v6h6" fill="#fff" />
      </svg>
    ),
  },
  {
    value: 'folder',
    label: 'Upload Folder',
    typeLabel: 'Folder file',
    accept: '',
    acceptedText: 'Folder with documents or text files',
    isDirectory: true,
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 text-amber-500" fill="currentColor">
        <path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H10l2 2h6.5A2.5 2.5 0 0 1 21 8.5v8A3.5 3.5 0 0 1 17.5 20h-11A3.5 3.5 0 0 1 3 16.5v-10Z" />
      </svg>
    ),
  },
  {
    value: 'video',
    label: 'Upload Videos',
    typeLabel: 'Video',
    accept: allowedVideoAccept,
    acceptedText: allowedVideoExtensions.join(', '),
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 text-violet-600" fill="currentColor">
        <path d="M4 6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Z" />
        <path d="M14 10.5 18 13l-4 2.5V10.5Z" fill="#fff" />
      </svg>
    ),
  },
  {
    value: 'audio',
    label: 'Upload Audio',
    typeLabel: 'Audio',
    accept: 'audio/*',
    acceptedText: '.mp3, .wav, .aac',
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 text-pink-500" fill="currentColor">
        <path d="M7 9v6a5 5 0 0 0 10 0V9" />
        <path
          d="M5 12h-1a2 2 0 0 0 2 2h1m12 0h1a2 2 0 0 0-2-2h-1"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

const emptyLabel = 'Choose input documents / files';
const readableExtensions = ['.txt', '.md', '.csv', '.json', '.rtf'];
const maxReadableFileSize = 240 * 1024;
const maxSourceSnippetLength = 12000;

function getFileExtension(fileName = '') {
  const extension = fileName.includes('.') ? `.${fileName.split('.').pop()?.toLowerCase() || ''}` : '';
  return extension;
}

function isReadableFile(file) {
  const extension = getFileExtension(file.name);
  return (
    file.type?.startsWith('text/') ||
    readableExtensions.includes(extension) ||
    extension === '.json'
  );
}

function readFileSnippet(file) {
  if (!isReadableFile(file) || file.size > maxReadableFileSize) {
    return Promise.resolve('');
  }

  return file
    .text()
    .then((content) => content.slice(0, maxSourceSnippetLength))
    .catch(() => '');
}

export default function SourcePicker({ onSelectionChange, resetSignal }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeUploadOption, setActiveUploadOption] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState([]);

  const documentsRef = useRef(null);
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const folderRef = useRef(null);

  const pickerMap = {
    documents: documentsRef,
    folder: folderRef,
    video: videoRef,
    audio: audioRef,
  };

  const openUploadModal = (option) => {
    setIsMenuOpen(false);
    setActiveUploadOption(option);
  };

  const openPicker = (type) => {
    pickerMap[type]?.current?.click();
  };

  const updateSelection = async (event, option) => {
    const files = Array.from(event.target.files || []);
    const acceptedFiles =
      option.value === 'video'
        ? files.filter((file) => {
            const extension = getFileExtension(file.name);
            return allowedVideoExtensions.includes(extension);
          })
        : files;

    const incomingFiles = await Promise.all(
      acceptedFiles.map(async (file) => {
        const relativePath = file.webkitRelativePath || file.name;
        const content = await readFileSnippet(file);

        return {
          name: file.name,
          path: relativePath,
          size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
          mimeType: file.type || 'unknown',
          type: option.typeLabel,
          sourceKind: option.value,
          content,
          key: `${option.typeLabel}:${relativePath}:${file.size}`,
        };
      })
    );

    if (!incomingFiles.length) {
      return;
    }

    setSelectedFiles((current) => {
      const existing = new Set(current.map((file) => file.key));
      return [...current, ...incomingFiles.filter((file) => !existing.has(file.key))];
    });

    event.target.value = '';
  };

  const removeSelectedFile = (fileKey) => {
    setSelectedFiles((current) => current.filter((file) => file.key !== fileKey));
  };

  const clearSelection = () => {
    setSelectedFiles([]);
    setIsMenuOpen(false);
    setActiveUploadOption(null);
  };

  useEffect(() => {
    clearSelection();
  }, [resetSignal]);

  useEffect(() => {
    onSelectionChange?.(selectedFiles.map(({ key, ...file }) => file));
  }, [onSelectionChange, selectedFiles]);

  const visibleFiles = activeUploadOption
    ? selectedFiles.filter((file) => file.type === activeUploadOption.typeLabel)
    : selectedFiles;
  const inlineVisibleFiles = selectedFiles.slice(0, 2);
  const inlineOverflowCount = Math.max(0, selectedFiles.length - inlineVisibleFiles.length);

  return (
    <section className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4">
      <div className="mb-3">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">
          Input source
        </p>
        <h3 className="text-base font-semibold text-slate-900">Choose Input Documents / Files</h3>
      </div>

      <div className="relative">
        <div className="inline-flex h-12 w-full max-w-xl items-center rounded-xl border border-slate-300 bg-white pl-4 pr-2 transition focus-within:border-slate-500">
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden py-2">
            {selectedFiles.length ? (
              <>
                {inlineVisibleFiles.map((file) => (
                <span
                  key={file.key}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700"
                >
                  <span className="max-w-[220px] truncate" title={file.name}>
                    {file.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeSelectedFile(file.key)}
                    className="flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition hover:text-slate-700"
                    aria-label={`Remove ${file.name}`}
                  >
                    <svg viewBox="0 0 24 24" className="h-3 w-3 fill-none stroke-current stroke-[2]">
                      <path d="M7 7 17 17M17 7 7 17" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </span>
                ))}
                {inlineOverflowCount > 0 && (
                  <span className="inline-flex shrink-0 items-center rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">
                    +{inlineOverflowCount} more
                  </span>
                )}
              </>
            ) : (
              <span className="text-sm text-slate-400">{emptyLabel}</span>
            )}
          </div>

          {selectedFiles.length > 0 && (
            <div className="mr-2 flex items-center">
              <button
                type="button"
                onClick={clearSelection}
                className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
              >
                Clear
              </button>
            </div>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsMenuOpen((current) => !current)}
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-all duration-200 hover:bg-slate-100 hover:text-slate-700 hover:rotate-90"
              aria-label="Open source options"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {isMenuOpen && (
              <div className="absolute right-0 top-11 z-20 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_16px_30px_rgba(15,23,42,0.12)]">
                {sourceOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => openUploadModal(option)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-slate-100">
                        {option.icon}
                      </span>
                      {option.label}
                    </span>
                    <span className="text-slate-400">+</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <p className="mt-2 text-xs text-slate-500">
          Upload one or more documents, videos, or audio references.
        </p>
      </div>

      <input
        ref={documentsRef}
        type="file"
        multiple
        accept={sourceOptions[0].accept}
        className="hidden"
        onChange={(event) => updateSelection(event, sourceOptions[0])}
      />
      <input
        ref={folderRef}
        type="file"
        multiple
        webkitdirectory=""
        directory=""
        className="hidden"
        onChange={(event) => updateSelection(event, sourceOptions[1])}
      />
      <input
        ref={videoRef}
        type="file"
        multiple
        accept={sourceOptions[2].accept}
        className="hidden"
        onChange={(event) => updateSelection(event, sourceOptions[2])}
      />
      <input
        ref={audioRef}
        type="file"
        multiple
        accept={sourceOptions[3].accept}
        className="hidden"
        onChange={(event) => updateSelection(event, sourceOptions[3])}
      />

      {activeUploadOption && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4">
          <div className="w-full max-w-3xl overflow-hidden rounded-[1.5rem] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.16)]">
            <div className="flex items-start justify-between px-6 py-5">
              <div>
                <p className="text-base font-semibold text-slate-900">{activeUploadOption.label}</p>
                <p className="mt-1 text-xs text-slate-500">Multi Select Available</p>
              </div>

              <button
                type="button"
                onClick={() => setActiveUploadOption(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close upload popup"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
                  <path d="M7 7 17 17M17 7 7 17" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            <div className="px-6 pb-5">
              <div className="flex min-h-[16rem] items-center justify-center rounded-[1.5rem] bg-gradient-to-b from-slate-50 to-white px-5 py-8 ring-1 ring-slate-200">
                <div className="w-full max-w-xl text-center">
                  <button
                    type="button"
                    onClick={() => openPicker(activeUploadOption.value)}
                    className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-500 shadow-[0_8px_18px_rgba(15,23,42,0.1)] ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-slate-800"
                    aria-label={`Choose ${activeUploadOption.label}`}
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]">
                      <path d="M12 5v14M5 12h14" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>

                  <p className="mt-4 text-sm font-semibold text-slate-900">
                    Click the plus icon to open your file picker
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    You can select multiple {activeUploadOption.typeLabel.toLowerCase()} files at once.
                  </p>

                  {visibleFiles.length > 0 && (
                    <div className="mt-5 rounded-2xl bg-white/80 p-3 ring-1 ring-slate-200">
                      <div className="mb-2 flex justify-end">
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600">
                          {visibleFiles.length} files
                        </span>
                      </div>

                      <div className="grid gap-2 text-left sm:grid-cols-2">
                        {visibleFiles.map((file) => (
                          <div
                            key={file.key}
                            className="rounded-xl bg-slate-50 px-3 py-2"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-slate-800">{file.name}</p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                  {file.type} • {file.size}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => removeSelectedFile(file.key)}
                                className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-white hover:text-rose-500"
                                aria-label={`Remove ${file.name}`}
                              >
                                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current stroke-[2]">
                                  <path d="M7 7 17 17M17 7 7 17" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-slate-50 px-6 py-3.5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-medium text-slate-700">
                  Multi Select Available - Accepted format: {activeUploadOption.acceptedText}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveUploadOption(null)}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
