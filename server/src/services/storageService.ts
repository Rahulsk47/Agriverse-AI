import { agriRepository, StorageFileRecord } from '../repositories/agriRepository.ts';

export class StorageService {
  public async uploadFile(
    userUid: string,
    input: {
      bucketId: StorageFileRecord['bucketId'];
      farmId?: string;
      originalFilename: string;
      mimeType: string;
      sizeBytes: number;
      contentBase64?: string;
    }
  ): Promise<StorageFileRecord> {
    return await agriRepository.uploadStorageFile(userUid, input);
  }

  public async getFile(userUid: string, fileId: string): Promise<StorageFileRecord> {
    return await agriRepository.getStorageFile(userUid, fileId);
  }
}

export const storageService = new StorageService();
