// The build that is live right now. UpdateNotice compares it with the build the page was loaded from.
export function GET() {
  return Response.json({ build: process.env.NEXT_PUBLIC_BUILD_ID });
}
