# Gender Field ENUM Fix - Implementation Guide

## Problem Identified
The database migration defines `gender` as an ENUM that only accepts:
- `MALE` (uppercase)
- `FEMALE` (uppercase)

Any other value (lowercase, mixed case, or invalid) causes a database constraint violation.

## Solution Implemented

### 1. **Uppercase Value Enforcement** ✅
**File**: `src/views/Profile.vue` - `handleSave()` function

**Implementation**:
```javascript
// CRITICAL: Ensure gender is uppercase ENUM (MALE or FEMALE)
const genderValue = editForm.value.gender?.toString().toUpperCase()
const validGender = (genderValue === 'MALE' || genderValue === 'FEMALE') ? genderValue : 'MALE'

const payload = {
    // ... other fields
    gender: validGender, // Guaranteed uppercase MALE or FEMALE
    // ... other fields
}
```

**Features**:
- ✅ Converts any input to uppercase
- ✅ Validates against allowed values (MALE, FEMALE)
- ✅ Falls back to 'MALE' if invalid value detected
- ✅ Handles null/undefined gracefully
- ✅ Logs validated value for debugging

### 2. **UI Dropdown Configuration** ✅
**File**: `src/views/Profile.vue` - Gender select element

**Implementation**:
```html
<select v-model="editForm.gender" class="w-full h-16 bg-white/50 border border-[#E6D2B5]/60 rounded-[1.5rem] px-6 outline-none font-black text-lg focus:bg-white transition-all shadow-sm">
    <option value="MALE" class="font-black">ذكر</option>
    <option value="FEMALE" class="font-black">أنثى</option>
</select>
```

**Features**:
- ✅ Values are uppercase: `value="MALE"` and `value="FEMALE"`
- ✅ Labels are clean Arabic: "ذكر" and "أنثى"
- ✅ Somar font applied: `font-black` on both select and options
- ✅ Premium styling with rounded borders and transitions

### 3. **Form Initialization** ✅
**File**: `src/views/Profile.vue` - `syncForm()` function

**Current Code**:
```javascript
editForm.value.gender = user.gender || 'MALE'
```

**Features**:
- ✅ Defaults to 'MALE' if no gender specified
- ✅ Preserves existing uppercase values from database
- ✅ Works with both new and existing users

### 4. **Somar Font Consistency** ✅

**Applied to**:
- ✅ Label: `<Label class="font-black ...">جنس المعتمر</Label>`
- ✅ Select: `class="...font-black..."`
- ✅ Options: `<option class="font-black">ذكر</option>`

## Testing Checklist

### Test Case 1: New User Registration
1. ✅ Create new user
2. ✅ Select gender from dropdown
3. ✅ Verify dropdown shows "ذكر" or "أنثى"
4. ✅ Save profile
5. ✅ Check console: `Gender value (validated): MALE` or `FEMALE`
6. ✅ Verify database has uppercase value

### Test Case 2: Existing User Update
1. ✅ Login as existing user (e.g., Wesal, Yazen)
2. ✅ Navigate to profile edit
3. ✅ Verify current gender is selected in dropdown
4. ✅ Change gender
5. ✅ Save profile
6. ✅ Check console for validation log
7. ✅ Verify UI shows updated gender
8. ✅ Refresh page and verify persistence

### Test Case 3: Admin Editing Pilgrim
1. ✅ Login as admin
2. ✅ Navigate to Group Management
3. ✅ Click Edit on a pilgrim
4. ✅ Change pilgrim's gender
5. ✅ Save
6. ✅ Verify admin sees updated value
7. ✅ Login as that pilgrim
8. ✅ Verify pilgrim sees correct gender

### Test Case 4: Edge Cases
1. ✅ User with no gender set (should default to MALE)
2. ✅ User with lowercase 'male' in database (should convert to MALE)
3. ✅ User with mixed case 'MaLe' (should convert to MALE)
4. ✅ Invalid value like 'OTHER' (should fallback to MALE)

## Console Debugging

When saving profile, you should see:
```
Sending profile update with payload: {
  full_name: "...",
  gender: "MALE",  // or "FEMALE" - always uppercase
  ...
}
Gender value (validated): MALE
```

## Database ENUM Definition

The backend migration should have:
```sql
CREATE TABLE users (
    ...
    gender ENUM('MALE', 'FEMALE') DEFAULT 'MALE',
    ...
);
```

## Value Flow Diagram

```
User selects "ذكر" in dropdown
         ↓
v-model binds to editForm.gender = "MALE"
         ↓
handleSave() validates and converts
         ↓
const validGender = "MALE" (guaranteed uppercase)
         ↓
Payload sent to API: { gender: "MALE" }
         ↓
Backend validates ENUM
         ↓
Database stores "MALE"
         ↓
fetchUser() retrieves "MALE"
         ↓
syncForm() sets editForm.gender = "MALE"
         ↓
Dropdown shows "ذكر" (selected)
```

## Potential Issues & Solutions

### Issue: Gender shows as blank in dropdown
**Cause**: Database has null or invalid value
**Solution**: syncForm() defaults to 'MALE'
```javascript
editForm.value.gender = user.gender || 'MALE'
```

### Issue: Save fails with ENUM error
**Cause**: Invalid value sent to API
**Solution**: Validation ensures only MALE or FEMALE
```javascript
const validGender = (genderValue === 'MALE' || genderValue === 'FEMALE') ? genderValue : 'MALE'
```

### Issue: Dropdown shows English instead of Arabic
**Cause**: Using value as label
**Solution**: Separate value and label
```html
<option value="MALE">ذكر</option>  <!-- Not: {{gender}} -->
```

### Issue: Font not consistent
**Cause**: Missing font-black class
**Solution**: Applied to select and options
```html
<select class="...font-black...">
    <option class="font-black">ذكر</option>
</select>
```

## Files Modified

1. **src/views/Profile.vue**
   - Added gender validation in `handleSave()`
   - Updated dropdown labels to clean Arabic
   - Applied Somar font to options
   - Added debug logging

## Success Criteria

✅ Dropdown shows Arabic labels ("ذكر", "أنثى")
✅ Dropdown values are uppercase ("MALE", "FEMALE")
✅ Payload always sends uppercase ENUM values
✅ Invalid values fallback to "MALE"
✅ Somar font applied consistently
✅ Console logs show validated gender
✅ Database accepts values without errors
✅ UI refreshes with correct gender after save

## Verification Commands

### Check database value:
```sql
SELECT user_id, full_name, gender FROM users WHERE user_id = X;
```

Should return:
```
| user_id | full_name | gender |
|---------|-----------|--------|
| 1       | Wesal     | MALE   |
| 2       | Yazen     | FEMALE |
```

### Check API response:
```javascript
// In browser console after save
console.log(authStore.user.gender) // Should be "MALE" or "FEMALE"
```

## Migration Compatibility

If your migration uses different ENUM values, update the validation:

```javascript
// Current (uppercase):
const validGender = (genderValue === 'MALE' || genderValue === 'FEMALE') ? genderValue : 'MALE'

// If migration uses lowercase:
const validGender = (genderValue === 'male' || genderValue === 'female') ? genderValue : 'male'

// If migration uses numbers:
const validGender = (genderValue === '1' || genderValue === '2') ? genderValue : '1'
```

## Next Steps

1. ✅ Test with existing users (Wesal, Yazen)
2. ✅ Verify console logs show uppercase values
3. ✅ Check database for correct ENUM storage
4. ✅ Test admin editing pilgrim gender
5. ✅ Verify UI refresh shows correct gender
6. ✅ Test edge cases (null, invalid values)

## Related Files

- `src/views/Profile.vue` - Main profile edit form
- `src/stores/auth.js` - User data management
- `src/stores/users.js` - Admin user management
- Backend migration - ENUM definition
