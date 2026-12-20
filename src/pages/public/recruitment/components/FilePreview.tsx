import React, { useEffect, useState } from 'react';

type Props = {
  file: File;
  alt: string;
  className?: string;
};

// A thumbnail of the file the visitor just picked. Read into a data URL
// rather than shown through an object URL: a blob URL created and revoked
// around a re-render leaves a broken image behind, and a photo that does not
// appear reads as a photo that was never taken.
const FilePreview: React.FC<Props> = ({ file, alt, className }) => {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const reader = new FileReader();
    reader.onload = () => {
      if (!cancelled) setSrc(typeof reader.result === 'string' ? reader.result : null);
    };
    reader.onerror = () => {
      if (!cancelled) setSrc(null);
    };
    reader.readAsDataURL(file);

    return () => {
      cancelled = true;
      reader.abort();
    };
  }, [file]);

  return src ? <img className={className} src={src} alt={alt} /> : null;
};

export default FilePreview;
