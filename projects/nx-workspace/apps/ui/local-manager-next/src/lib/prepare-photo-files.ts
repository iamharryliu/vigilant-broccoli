import { execFile } from 'child_process';
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import path from 'path';
import { promisify } from 'util';
import sharp from 'sharp';

const execFileAsync = promisify(execFile);

export const PHOTO_MAX_EDGE_PX = 2000;

const HEIC_EXTENSIONS = ['.heic', '.heif'];
const RESIZABLE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
const JPEG_EXTENSION = '.jpg';
const JPEG_TYPE = 'image/jpeg';
const CONVERSION_TIMEOUT_MS = 60 * 1000;
const TEMP_DIR_PREFIX = 'heic-convert-';

const extensionOf = (file: File) => path.extname(file.name).toLowerCase();

// Browsers other than Safari cannot render HEIC, and the prebuilt `sharp`
// cannot decode it, so it becomes JPEG with macOS `sips` like the file
// converter does; local-manager runs on a Mac.
const heicToJpeg = async (file: File) => {
  const workDir = await mkdtemp(path.join(tmpdir(), TEMP_DIR_PREFIX));
  try {
    const inputPath = path.join(workDir, path.basename(file.name));
    const outputName = `${path.parse(file.name).name}${JPEG_EXTENSION}`;
    const outputPath = path.join(workDir, outputName);
    await writeFile(inputPath, Buffer.from(await file.arrayBuffer()));
    await execFileAsync(
      'sips',
      ['-s', 'format', 'jpeg', inputPath, '--out', outputPath],
      { timeout: CONVERSION_TIMEOUT_MS },
    );
    return new File([await readFile(outputPath)], outputName, {
      type: JPEG_TYPE,
    });
  } catch (error) {
    const stderr = (error as { stderr?: string }).stderr?.trim();
    throw new Error(
      `Failed to convert ${file.name}: ${stderr?.split('\n').pop() || (error as Error).message}`,
    );
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
};

// `rotate()` bakes in the EXIF orientation before sharp drops the metadata,
// so phone photos stay upright. Smaller images keep their size.
const capSize = async (file: File) =>
  new File(
    [
      await sharp(Buffer.from(await file.arrayBuffer()))
        .rotate()
        .resize(PHOTO_MAX_EDGE_PX, PHOTO_MAX_EDGE_PX, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .toBuffer(),
    ],
    file.name,
    { type: file.type },
  );

// Other file types (GIF, video, ...) upload untouched.
const preparePhoto = async (file: File) => {
  const converted = HEIC_EXTENSIONS.includes(extensionOf(file))
    ? await heicToJpeg(file)
    : file;
  return RESIZABLE_EXTENSIONS.includes(extensionOf(converted))
    ? capSize(converted)
    : converted;
};

export const preparePhotoFiles = (files: File[]) =>
  Promise.all(files.map(preparePhoto));
