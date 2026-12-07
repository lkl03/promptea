// components/nav-preview/SideNavOff.tsx
//
// What a production build gets instead of the sidebar prototype: next.config.ts
// points "@/components/nav-preview/SideNav" here unless the build runs under
// `next dev` or with NEXT_PUBLIC_NAV_PREVIEW=1, so the prototype's code and CSS
// never reach a published bundle.

export default function SideNavOff() {
  return null;
}
