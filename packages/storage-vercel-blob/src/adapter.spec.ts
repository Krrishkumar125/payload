import { put } from '@vercel/blob'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@vercel/blob', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@vercel/blob')>()),
  put: vi.fn(async (pathname: string) => ({ pathname })),
}))

vi.mock('fs', async (importOriginal) => ({
  ...(await importOriginal<typeof import('fs')>()),
  openAsBlob: vi.fn(async () => new Blob(['file'])),
}))

import { createVercelBlobAdapter } from './adapter.js'

const adapter = createVercelBlobAdapter({
  access: 'public',
  addRandomSuffix: true,
  baseUrl: 'https://example.com',
  cacheControlMaxAge: 60,
  token: 'token',
})({ collection: { fields: [], slug: 'media', upload: {} }, prefix: '' })

describe('handleUpload with addRandomSuffix', () => {
  it.each([
    ['a processed client upload', '/tmp/client-upload', false],
    ['another temp file', '/tmp/other-upload', true],
  ])('should set addRandomSuffix for %s', async (_, tempFilePath, expected) => {
    await adapter.handleUpload({
      data: { filename: 'image.png' },
      file: {
        buffer: Buffer.alloc(0),
        filename: 'image.png',
        filesize: 4,
        mimeType: 'image/png',
        tempFilePath,
      },
      req: { context: { payloadClientUploadTempFilePath: '/tmp/client-upload' } },
      storageFilePath: 'issued/image.png',
    } as never)

    expect(vi.mocked(put)).toHaveBeenLastCalledWith(
      'issued/image.png',
      expect.anything(),
      expect.objectContaining({ addRandomSuffix: expected }),
    )
  })
})
