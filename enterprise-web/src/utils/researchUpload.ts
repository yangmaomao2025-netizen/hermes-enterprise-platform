export const RESEARCH_UPLOAD_MAX_FILE_SIZE_MB = 50;
export const RESEARCH_UPLOAD_MAX_FILE_SIZE_BYTES = RESEARCH_UPLOAD_MAX_FILE_SIZE_MB * 1024 * 1024;

export function formatResearchUploadFileSize(size: number) {
  if (size >= 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`;
  if (size >= 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${size} B`;
}

export function splitResearchUploadFilesBySize(files: File[]) {
  const validFiles: File[] = [];
  const oversizedFiles: string[] = [];

  files.forEach((file) => {
    if (file.size > RESEARCH_UPLOAD_MAX_FILE_SIZE_BYTES) {
      oversizedFiles.push(`${file.name}（${formatResearchUploadFileSize(file.size)}）`);
      return;
    }
    validFiles.push(file);
  });

  return { validFiles, oversizedFiles };
}

export function buildResearchUploadLimitMessage(sourceLabel: string, oversizedFiles: string[]) {
  return `${sourceLabel}单个文件不能超过 ${RESEARCH_UPLOAD_MAX_FILE_SIZE_MB} MB：${oversizedFiles.join('、')}`;
}
