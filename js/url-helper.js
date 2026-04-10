// js/url-helper.js
// Utility to convert common sharing links (like Google Drive) to direct embed/view links

const getDirectLink = (url, mode = 'view') => {
  if (!url) return "";
  
  // 1. Google Drive Sharing Links
  // Format: https://drive.google.com/file/d/FILE_ID/view?usp=sharing or .../preview
  const driveRegex = /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/;
  const match = url.match(driveRegex);
  if (match && match[1]) {
    const fileId = match[1];
    if (mode === 'download') {
      return `https://drive.google.com/uc?id=${fileId}&export=download`;
    } else if (mode === 'embed') {
      return `https://drive.google.com/file/d/${fileId}/preview`;
    }
    // Default view/direct image link
    return `https://drive.google.com/uc?id=${fileId}`;
  }

  // 2. Already transformed or direct links
  return url;
};

const isImageURL = (url) => {
  if (!url) return false;
  const directUrl = getDirectLink(url).toLowerCase();
  return directUrl.match(/\.(jpeg|jpg|gif|png|webp|bmp)$/) != null || 
         url.includes('drive.google.com/uc?export=view');
};

// Export to window for global access
window.urlHelper = { getDirectLink, isImageURL };
