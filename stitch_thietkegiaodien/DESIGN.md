---
name: Homer
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#5b4041'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#8f6f71'
  outline-variant: '#e3bdbf'
  surface-tint: '#bc0b3b'
  primary: '#b90538'
  on-primary: '#ffffff'
  primary-container: '#dc2c4f'
  on-primary-container: '#fffbff'
  inverse-primary: '#ffb2b7'
  secondary: '#565e74'
  on-secondary: '#ffffff'
  secondary-container: '#dae2fd'
  on-secondary-container: '#5c647a'
  tertiary: '#006a43'
  on-tertiary: '#ffffff'
  tertiary-container: '#008656'
  on-tertiary-container: '#f6fff6'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdadb'
  primary-fixed-dim: '#ffb2b7'
  on-primary-fixed: '#40000d'
  on-primary-fixed-variant: '#92002a'
  secondary-fixed: '#dae2fd'
  secondary-fixed-dim: '#bec6e0'
  on-secondary-fixed: '#131b2e'
  on-secondary-fixed-variant: '#3f465c'
  tertiary-fixed: '#82f9ba'
  tertiary-fixed-dim: '#64dca0'
  on-tertiary-fixed: '#002112'
  on-tertiary-fixed-variant: '#005233'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  container-max: 1280px
  gutter: 24px
  margin-desktop: 40px
  margin-mobile: 20px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 32px
---

## Brand & Style
The design system is built for a modern homestay booking platform tailored to the vibrant Ho Chi Minh City market. The brand personality is welcoming, efficient, and sophisticated, aiming to evoke a sense of "coming home" while maintaining the polish of a high-end travel service. 

The aesthetic follows a **Minimalist Modern** approach. It prioritizes clarity and high-quality photography, utilizing generous whitespace to reduce cognitive load during the booking process. The interface feels light and airy, ensuring that the diverse property listings remain the focal point. By blending clean structural lines with soft organic shapes, the design system establishes a trustworthy environment for both hosts and travelers.

## Colors
This design system utilizes a high-clarity palette designed for legibility and brand recognition.

- **Primary (Rose 500):** Used for call-to-action buttons, price highlights, and key brand touchpoints. It represents energy and the warmth of Vietnamese hospitality.
- **Secondary (Slate 900):** Used for primary headings and navigation links to provide strong visual grounding and authority.
- **Neutral (Slate 500):** Applied to secondary text, icons, and borders to maintain a clean, de-cluttered look.
- **Surface:** The background remains pure white (`#ffffff`) to maximize contrast, while secondary sections or card backgrounds use a subtle gray (`#f9fafb`) to create soft visual separation without the need for heavy lines.

## Typography
The system relies exclusively on **Inter**, a typeface designed for maximum readability on digital screens. 

For the Vietnamese language (Tiếng Việt), special attention is paid to line height to ensure that diacritics do not clash between lines of text. Headings use tighter letter spacing and heavier weights to create a strong hierarchy, while body text uses a standard 1.5x line-height ratio to ensure comfortable reading of property descriptions and reviews. 

On mobile devices, display sizes are scaled down to prevent text wrapping issues, while maintaining the same weight and character to preserve brand consistency.

## Layout & Spacing
The layout follows a **Fluid Grid** model with fixed maximum constraints for desktop viewing.

- **Desktop:** A 12-column grid with 24px gutters. Content is centered within a 1280px max-width container.
- **Tablet:** An 8-column grid with 20px gutters.
- **Mobile:** A 4-column grid with 16px gutters and 20px side margins.

Vertical rhythm is maintained through a base 8px scale. Component spacing should favor "Stack" logic (e.g., 16px between a title and its description, 32px between distinct sections). Use generous padding within cards (24px) to emphasize the minimalist, premium feel.

## Elevation & Depth
Depth is communicated through **Ambient Shadows** rather than lines. This creates a "layered" effect that feels tactile and modern.

- **Base Level (Level 0):** Used for the main background. Flat white.
- **Card Level (Level 1):** Uses a very soft, diffused shadow (`0 1px 3px rgba(0,0,0,0.05)`). This is the default state for property cards.
- **Interactive Level (Level 2):** On hover, cards transition to a medium shadow (`0 10px 15px -3px rgba(0,0,0,0.1)`) and slightly lift (translateY -2px).
- **Overlay Level (Level 3):** Used for modals and floating search bars. Uses a deep, protective shadow to focus user attention and suggest physical distance from the background.

## Shapes
The shape language is defined by **Rounded** geometry to evoke friendliness and safety. 

- **Primary Buttons & Inputs:** Use `rounded-xl` (12px) to provide a soft, modern touchpoint.
- **Property Cards:** Use `rounded-2xl` (16px) for the main container and internal images to create a cohesive, "nested" look.
- **Search Bars & Badges:** Use `rounded-full` (pill) for secondary navigation elements and tags (e.g., "Siêu chủ nhà") to distinguish them from functional layout containers.

## Components

### Buttons
- **Primary:** Background `#f43f5e`, Text `#ffffff`, `rounded-xl`. High-contrast for main actions like "Đặt phòng ngay".
- **Secondary:** Background `#f9fafb`, Text `#0f172a`, `rounded-xl`. Used for "Xem thêm" or "Lọc".

### Inputs & Search
- Search bars should be prominent, using `rounded-full` with a soft shadow. 
- Form inputs use a subtle 1px border (`#e2e8f0`) that transitions to the primary color on focus. Labels should always be visible above the input field for accessibility.

### Cards
- Property cards are the core component. They feature a `rounded-2xl` image at the top, followed by a headline, rating, and price. 
- Images should have a 4:3 aspect ratio.
- Use a small "Heart" icon in the top right of the image for favorites, using a translucent backdrop blur.

### Lists & Navigation
- Navigation uses a sticky header with a subtle bottom border or soft shadow.
- Mobile navigation relies on a bottom tab bar for ergonomic access to "Tìm kiếm", "Yêu thích", and "Chuyến đi".

### Chips & Badges
- Used for property features (e.g., "Wifi miễn phí", "Hồ bơi"). 
- Styling: `rounded-md`, light gray background, small label-md text.