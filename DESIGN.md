---
version: alpha
name: GiaPha-OS
description: A calm, minimal, and secure open-source family tree platform designed for Vietnamese families to preserve their lineage and heritage.
colors:
  primary: '#26342e'
  secondary: '#5d7268'
  tertiary: '#347367'
  neutral: '#f4f8f6'
  surface: '#ffffff'
  border: '#e1eae5'
  error: '#dc2626'
typography:
  headline-display:
    fontFamily: Be Vietnam Pro
    fontSize: 64px
    fontWeight: 600
    lineHeight: 1.1
  headline-lg:
    fontFamily: Be Vietnam Pro
    fontSize: 30px
    fontWeight: 600
    lineHeight: 1.2
  headline-md:
    fontFamily: Be Vietnam Pro
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.3
  body-lg:
    fontFamily: Be Vietnam Pro
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  body-md:
    fontFamily: Be Vietnam Pro
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Be Vietnam Pro
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.4
  label-lg:
    fontFamily: Be Vietnam Pro
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.4
  label-md:
    fontFamily: Be Vietnam Pro
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: 4px
  md: 8px
  lg: 12px
  xl: 14px
  '3xl': 20px
  full: 9999px
spacing:
  base: 16px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  '2xl': 48px
  '3xl': 64px
  gutter: 24px
  margin: 32px
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.surface}'
    rounded: '{rounded.xl}'
    padding: 16px
  button-primary-hover:
    backgroundColor: '#4a6155'
  button-accent:
    backgroundColor: '{colors.tertiary}'
    textColor: '{colors.surface}'
    rounded: '{rounded.full}'
    padding: 10px
  button-outline:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.secondary}'
    rounded: '{rounded.xl}'
    padding: 16px
  button-outline-hover:
    backgroundColor: '#f6f9f7'
  divider:
    backgroundColor: '{colors.border}'
    height: 1px
  badge-error:
    backgroundColor: '{colors.error}'
    textColor: '{colors.surface}'
    rounded: '{rounded.sm}'
    padding: 4px 8px
  card-feature:
    backgroundColor: '{colors.surface}'
    rounded: '{rounded.3xl}'
    padding: 28px
---

# GiaPha-OS design system

## Overview

GiaPha-OS is a calm, minimal, and secure open-source family tree platform for Vietnamese families to preserve, trace, and pass down lineage, history, and cultural traditions. The interface favors quiet surfaces and clear grouping over decoration.

The visual language uses soft mist-sage backgrounds, crisp white surfaces with thin borders, and restrained jade accents. One sans-serif family (Be Vietnam Pro) carries both headings and body text so every screen feels calm, legible, and easy to scan.

## Core UI rules

- Use `14px` for all content text: body copy, buttons, data, labels, form controls, metadata, and other interactive text. Reserve `16px` and larger sizes for headings and subheadings only.
- Use sentence case for headings. Do not capitalize or uppercase headings. Product names keep their official title case.
- Do not alter font tracking. Do not use tracking utility classes or custom letter spacing.
- Do not use bold weight utilities. Use `font-semibold` for headings and `font-medium` for bold inline text.
- Keep related text closer together than the spacing around the content group it belongs to. Prefer a small gap or margin between a heading and its supporting copy, then a larger gap before the next group.
- Optically align spacing around text. Account for line height; vertical spacing is typically slightly smaller than horizontal spacing.
- Never combine a border with a drop shadow. Use a border for definition or a shadow for elevation, not both on the same element. Prefer a border over a shadow.
- Use concentric border radii. When borders or rings are separated by `8px` or less, the outer radius equals the inner radius plus the padding between them. Circular elements remain `rounded-full`.

## Colors

- **Primary (#26342E):** Deep sage ink for headlines, branding, and important actions.
- **Secondary (#5D7268):** Muted leaf grey for metadata, inactive states, icons, and supporting structure.
- **Tertiary (#347367):** Soft jade for focus outlines, badges, and key interactive highlights.
- **Neutral (#F4F8F6):** Mist for the main canvas.
- **Surface (#FFFFFF):** White for content layers and navigation surfaces.
- **Border (#E1EAE5):** Soft sage border for component definition when no shadow is used.

The Tailwind `stone-*` scale is remapped to cool sage-grey and `amber-*` to jade in `app/globals.css`, so those utility names resolve to the palette above.

## Typography

Be Vietnam Pro is used for headings, branding, body copy, controls, dense data, and family tree structures. Body and control text is always 14px. Headings start at 16px and use semibold weight. Do not use visual transforms to force text into uppercase or title case; write the copy in sentence case instead.

## Layout and spacing

Use a fluid, mobile-first layout with a maximum content width of 1280px. Group related controls and content with consistent spacing. Keep the gap between a heading and its supporting text smaller than the gap between that group and the next section. For text blocks, use line height to preserve readability and reduce vertical gaps slightly when the text has multiple lines.

The family tree uses standardized spacing for nodes and relationship lines. Large structures may scroll horizontally, but controls and labels remain 14px for consistent scanning.

## Elevation and shapes

Prefer flat surfaces separated by hairline borders; avoid blur, glow, and hover lift effects. A surface may use the existing soft shadow tokens or an existing border, but never both at once. Focus rings are allowed; when a ring surrounds a bordered or nested surface, use concentric radii and keep the separation at or below 8px only when the radii mathematically match.

Use the existing rounded tokens. Main content cards use the established organic curves, controls use the established button and input radii, and circular shapes are reserved for avatars, indicators, and compact icon controls.

## Components

- **Primary button:** Deep sage background, white 14px text, medium weight, and the existing rounded-xl shape. Hover darkens the fill only; no lift or shadow.
- **Action button:** Jade background, white 14px text, and the existing rounded-full shape.
- **Outline button:** White surface with a border and secondary 14px text. It has no shadow.
- **Family node card:** White surface with the existing rounded shape and a clear, non-conflicting border or shadow treatment. Avatars are circular.
- **Dialogs and modals:** Full-screen masks on mobile and centered rounded drawers on desktop. Use either a border or a shadow for the dialog surface, with clean dividers and consistent internal padding.
- **Popup menus:** A button that opens a menu (account, export) uses `hooks/usePopupMenu.ts`: a press outside or Esc closes it, Esc puts focus back on the button, and the button carries `aria-expanded` and `aria-controls` (no `aria-haspopup`: the panel is a Tab list, not an arrow-key menu). Dialogs are native `<dialog>` elements opened through `hooks/useModalA11y.ts` instead.
- **Icon-only buttons:** Give the button `type='button'` and an `aria-label` with the same translated text as its `title`, and mark the icon `aria-hidden='true'`. Buttons whose text is hidden on small screens (`hidden sm:inline`) need the `aria-label` too. A button repeated per item (expand/collapse of a tree branch) names its item in the `aria-label` (`branchOf`: "Nhánh {name}") and carries the state in `aria-expanded`/`aria-pressed`, not in the label.
- **Photos and icons next to a name:** an avatar beside the person's visible name gets `alt=''` so the name is read once. `MaleIcon`/`FemaleIcon` take `label` (`t('male')`/`t('female')`) when no text says the gender; without it they are `aria-hidden`.
- **Animation:** Import `m` (never `motion`) from `framer-motion`. `components/MotionProvider.tsx` loads the animation features after the first render (`LazyMotion strict`, so `motion.*` throws); until then `m` elements show their `initial` state, so keep entrance animations short and never hide content that has no animation.
- **Hover-only content:** Content shown on `group-hover` must also show for keyboard focus and touch screens: add `group-focus-within:` and `[@media(hover:none)]:` variants (see `components/galleryCardReveal.ts`).

## Do's and don'ts

- Do use Be Vietnam Pro for headings, branding, and UI text.
- Do write visible headings in sentence case, including Vietnamese headings such as “Chi tiết thành viên”.
- Do verify contrast for jade actions.
- Do use spacing and line height to establish hierarchy before adding decoration.
- Don't use tracking utilities, forced capitalization, bold weight utilities, or body text larger than 14px.
- Don't combine borders and drop shadows on one element.
- Don't add decorative grids, colored glow blobs, or hover lift effects.
- Don't invent new colors, radii, spacing, or shadow tokens; use the tokens defined above.
