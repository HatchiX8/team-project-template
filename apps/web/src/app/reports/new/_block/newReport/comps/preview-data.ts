/** 已選擇的附件；`file` 送出時放進 FormData，`url` 只供圖片預覽。 */
export type PreviewFile = {
  file: File;
  name: string;
  size: number;
  url: string;
  kind: "image" | "video" | "file";
};
