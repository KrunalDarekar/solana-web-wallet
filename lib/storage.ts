import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'

const endpoint = process.env.SPACES_ENDPOINT // e.g. https://nyc3.digitaloceanspaces.com
const cdnEndpoint = process.env.SPACES_CDN_ENDPOINT // e.g. https://bucket.nyc3.cdn.digitaloceanspaces.com (optional)
const region = process.env.SPACES_REGION || 'us-east-1'
const accessKeyId = process.env.SPACES_KEY
const secretAccessKey = process.env.SPACES_SECRET
const bucket = process.env.SPACES_BUCKET

if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) {
  // We don't throw at import time to avoid server crashes; runtime checks will validate
}

let s3: S3Client | null = null
function getClient() {
  if (!s3) {
    s3 = new S3Client({
      region,
      endpoint,
      forcePathStyle: false,
      credentials: { accessKeyId: accessKeyId || '', secretAccessKey: secretAccessKey || '' },
    })
  }
  return s3
}

export type UploadResult = { key: string; url: string }

export async function uploadToSpaces(key: string, body: Buffer | Uint8Array | Blob | string, contentType: string): Promise<UploadResult> {
  if (!endpoint || !bucket) throw new Error('Spaces not configured')
  const client = getClient()
  await client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body as Buffer | Uint8Array | Blob | string,
    ContentType: contentType,
    ACL: 'public-read',
  }))
  const originUrl = `${endpoint.replace(/\/$/, '')}/${bucket}/${encodeURIComponent(key)}`
  const url = cdnEndpoint ? `${cdnEndpoint.replace(/\/$/, '')}/${encodeURIComponent(key)}` : originUrl
  return { key, url }
}
