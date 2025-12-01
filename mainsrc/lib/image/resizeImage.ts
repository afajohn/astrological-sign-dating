// Simple resize utility - if expo-image-manipulator is not available,
// this will just return the original URI
const MAX_DIM = 2048;

/**
 * Resizes an image if it exceeds the maximum dimension while maintaining aspect ratio
 * Returns the original URI if resizing is not needed or if expo-image-manipulator is not available
 */
export const resizeImageIfNeeded = async (
  uri: string,
  width?: number | null,
  height?: number | null,
): Promise<{ uri: string; width: number; height: number }> => {
  // If dimensions are not provided or are within limits, return as-is
  if (!width || !height || (width <= MAX_DIM && height <= MAX_DIM)) {
    return { uri, width: width ?? 0, height: height ?? 0 };
  }

  // Try to use expo-image-manipulator if available
  try {
    const ImageManipulator = require('expo-image-manipulator');
    
    // Calculate new dimensions maintaining aspect ratio
    let newWidth = width;
    let newHeight = height;

    if (width > height) {
      // Landscape: width is the limiting factor
      if (width > MAX_DIM) {
        newWidth = MAX_DIM;
        newHeight = Math.round((height * MAX_DIM) / width);
      }
    } else {
      // Portrait or square: height is the limiting factor
      if (height > MAX_DIM) {
        newHeight = MAX_DIM;
        newWidth = Math.round((width * MAX_DIM) / height);
      }
    }

    // Resize the image
    const manipulatedImage = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: newWidth, height: newHeight } }],
      { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG },
    );

    return {
      uri: manipulatedImage.uri,
      width: manipulatedImage.width,
      height: manipulatedImage.height,
    };
  } catch (e) {
    // If expo-image-manipulator is not available, return original
    // The validation will catch oversized images
    console.warn('expo-image-manipulator not available, skipping resize:', e);
    return { uri, width: width ?? 0, height: height ?? 0 };
  }
};

