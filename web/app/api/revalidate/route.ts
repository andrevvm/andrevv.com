import { revalidateTag } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { isValidSignature, SIGNATURE_HEADER_NAME } from '@sanity/webhook'
import { PROJECTS_TAG } from '@/lib/api'

export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET
  const signature = request.headers.get(SIGNATURE_HEADER_NAME)
  const body = await request.text()

  if (
    !secret ||
    !signature ||
    !(await isValidSignature(body, signature, secret))
  ) {
    return NextResponse.json({ message: 'Invalid signature' }, { status: 401 })
  }

  revalidateTag(PROJECTS_TAG, { expire: 0 })
  return NextResponse.json({ revalidated: true, now: Date.now() })
}
