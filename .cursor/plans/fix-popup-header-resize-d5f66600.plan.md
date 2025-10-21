<!-- d5f66600-8fd5-416d-9c9f-d95851d8b318 7c54b30a-d01b-4001-98c9-38d72a14adca -->
# Fix Close Button Position When Save/Cancel Buttons Appear

## Problem

When the save (ذخیره) and cancel (لغو) buttons appear in the theme editor popup header, the X (close) button shifts position because the buttons are conditionally rendered in the same flex container.

## Solution

Reserve a fixed width space for the save/cancel buttons container so the X button maintains its position whether the buttons are visible or hidden.

## Implementation

### File: `src/components/admin/theme-editor.tsx` (around line 988-1054)

Restructure the button container to have a fixed-width wrapper for the action buttons:

1. Wrap the conditional save/cancel buttons in a fixed-width container
2. Keep the X button separate so it stays in the same position

Change from:

```typescript
<div className="flex items-center space-x-2 min-h-[48px]">
  {(hasUnsavedChanges || hasMenuChanges) && (
    <>
      <button className="btn btn-save">...</button>
      <button className="btn btn-cancel">...</button>
    </>
  )}
  <Button>X</Button>
</div>
```

To:

```typescript
<div className="flex items-center space-x-2 min-h-[48px]">
  <div className="w-[216px] flex items-center justify-end space-x-2">
    {(hasUnsavedChanges || hasMenuChanges) && (
      <>
        <button className="btn btn-save">...</button>
        <button className="btn btn-cancel">...</button>
      </>
    )}
  </div>
  <Button>X</Button>
</div>
```

The `w-[216px]` reserves space for: 2 buttons (100px each) + margins (8px * 2) = ~216px total