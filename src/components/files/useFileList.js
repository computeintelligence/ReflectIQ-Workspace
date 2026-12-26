import { useState } from "react";

// What a list does when the more-options menu changes one of its files.
export default function useFileList(initial = null) {
  const [files, setFiles] = useState(initial);
  return {
    files,
    setFiles,
    menu: {
      onChange: (file) => setFiles((now) => now.map((item) => (item.id === file.id ? { ...item, ...file } : item))),
      onAdd: (file) => setFiles((now) => [file, ...(now || [])]),
      onRemove: (file) => setFiles((now) => now.filter((item) => item.id !== file.id)),
    },
  };
}
