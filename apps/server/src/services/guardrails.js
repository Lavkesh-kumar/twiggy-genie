function checkDiet(vegType, jainFriendly, diet) {
  if (diet === 'veg') {
    if (vegType === 'nonveg') return { code: 'DIET_VIOLATION', message: 'Dish is non-vegetarian but your profile is vegetarian.' };
    if (vegType === 'egg')    return { code: 'DIET_VIOLATION', message: 'Dish contains egg but your profile is vegetarian.' };
  }
  if (diet === 'jain' && !jainFriendly) {
    return { code: 'DIET_VIOLATION', message: 'Dish is not Jain-friendly.' };
  }
  if (diet === 'eggetarian' && vegType === 'nonveg') {
    return { code: 'DIET_VIOLATION', message: 'Dish is non-vegetarian but your profile is eggetarian.' };
  }
  return null;
}

function getAllergenMatches(dishAllergens, userAllergens) {
  if (!userAllergens || userAllergens.length === 0) return [];
  const norm = s => s.toLowerCase().replace(/[\s_-]/g, '');
  const userSet = new Set(userAllergens.map(norm));
  return (dishAllergens || []).filter(allergen => userSet.has(norm(allergen)));
}

function checkAllergens(dishAllergens, userAllergens) {
  const [hit] = getAllergenMatches(dishAllergens, userAllergens);
  if (hit) return { code: 'ALLERGEN_VIOLATION', message: `Dish contains "${hit}" which is in your allergen list.` };
  return null;
}

function checkDish(dish, user) {
  const violations = [];
  const d = checkDiet(dish.veg_type, dish.jain_friendly, user.diet);
  if (d) violations.push(d);
  const a = checkAllergens(dish.allergens || [], user.allergens || []);
  if (a) violations.push(a);
  return violations;
}

function sanitizeDescription(desc) {
  return (desc || '')
    .replace(/<[^>]*>/g, '')
    .replace(/\[INST\].*?\[\/INST\]/gs, '')
    .slice(0, 500);
}

module.exports = { checkDiet, checkAllergens, getAllergenMatches, checkDish, sanitizeDescription };
