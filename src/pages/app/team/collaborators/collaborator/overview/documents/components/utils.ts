export const getFileType = (filename: string): string => {
  if (!filename) return 'Autre';
  
  const extension = filename.split('.').pop()?.toLowerCase() || '';
  
  // PDF
  if (extension === 'pdf') {
    return 'PDF';
  }
  
  // Images
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp', 'ico', 'tiff', 'tif'];
  if (imageExtensions.includes(extension)) {
    return 'Image';
  }
  
  // Videos
  const videoExtensions = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm', 'mkv', 'm4v', '3gp', 'ogv'];
  if (videoExtensions.includes(extension)) {
    return 'Vidéo';
  }
  
  // Audio
  const audioExtensions = ['mp3', 'wav', 'flac', 'aac', 'ogg', 'wma', 'm4a', 'opus'];
  if (audioExtensions.includes(extension)) {
    return 'Audio';
  }
  
  // Documents (xlsx, csv, docx, doc)
  const documentExtensions = ['xlsx', 'xls', 'csv', 'docx', 'doc', 'ppt', 'pptx', 'odt', 'ods'];
  if (documentExtensions.includes(extension)) {
    return 'Document';
  }
  
  return 'Autre';
};

