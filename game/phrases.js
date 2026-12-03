// phrases.js — the case files: public-domain English proverbs and idioms, grouped in
// three tiers of escalating length. Every entry is { text, hint } where the hint names
// the category and what the saying is about. All of these are centuries-old folk
// sayings; no lyrics, no film lines, nothing under copyright.

export const TIERS = [
  // Tier 1 — short and friendly openers.
  [
    { text: 'TIME IS MONEY', hint: 'Proverb · about wasting time' },
    { text: 'EASY COME EASY GO', hint: 'Idiom · about luck and loss' },
    { text: 'PRACTICE MAKES PERFECT', hint: 'Proverb · about practice' },
    { text: 'BETTER LATE THAN NEVER', hint: 'Proverb · about being late' },
    { text: 'ACTIONS SPEAK LOUDER THAN WORDS', hint: 'Proverb · about deeds' },
    { text: 'THE EARLY BIRD CATCHES THE WORM', hint: 'Proverb · about rising early' },
    { text: 'LOOK BEFORE YOU LEAP', hint: 'Proverb · about caution' },
    { text: 'HASTE MAKES WASTE', hint: 'Proverb · about rushing' },
    { text: 'HONESTY IS THE BEST POLICY', hint: 'Proverb · about honesty' },
    { text: 'KNOWLEDGE IS POWER', hint: 'Proverb · about learning' },
  ],
  // Tier 2 — medium length, a little trickier.
  [
    { text: 'A STITCH IN TIME SAVES NINE', hint: 'Proverb · about fixing things early' },
    { text: 'DO NOT COUNT YOUR CHICKENS BEFORE THEY HATCH', hint: 'Proverb · about patience' },
    { text: 'THE PEN IS MIGHTIER THAN THE SWORD', hint: 'Proverb · about words' },
    { text: 'WHEN IN ROME DO AS THE ROMANS DO', hint: 'Proverb · about fitting in' },
    { text: 'TOO MANY COOKS SPOIL THE BROTH', hint: 'Proverb · about teamwork' },
    { text: 'A PICTURE IS WORTH A THOUSAND WORDS', hint: 'Proverb · about images' },
    { text: 'BIRDS OF A FEATHER FLOCK TOGETHER', hint: 'Proverb · about friendship' },
    { text: 'DO NOT PUT ALL YOUR EGGS IN ONE BASKET', hint: 'Proverb · about risk' },
    { text: 'THE GRASS IS ALWAYS GREENER ON THE OTHER SIDE', hint: 'Proverb · about envy' },
    { text: 'ABSENCE MAKES THE HEART GROW FONDER', hint: 'Proverb · about missing someone' },
  ],
  // Tier 3 — the long haul: the thief's finest work.
  [
    { text: 'A JOURNEY OF A THOUSAND MILES BEGINS WITH A SINGLE STEP', hint: 'Proverb · about big beginnings' },
    { text: 'PEOPLE WHO LIVE IN GLASS HOUSES SHOULD NOT THROW STONES', hint: 'Proverb · about criticising others' },
    { text: 'YOU CAN LEAD A HORSE TO WATER BUT YOU CANNOT MAKE IT DRINK', hint: 'Proverb · about stubbornness' },
    { text: 'DO NOT CROSS THE BRIDGE UNTIL YOU COME TO IT', hint: 'Proverb · about worrying early' },
    { text: 'THE BEST THINGS IN LIFE ARE FREE', hint: 'Proverb · about what matters' },
    { text: 'WHERE THERE IS A WILL THERE IS A WAY', hint: 'Proverb · about determination' },
    { text: 'AN APPLE A DAY KEEPS THE DOCTOR AWAY', hint: 'Proverb · about health' },
    { text: 'LAUGHTER IS THE BEST MEDICINE', hint: 'Proverb · about laughter' },
    { text: 'CURIOSITY KILLED THE CAT', hint: 'Proverb · about curiosity' },
    { text: 'FORTUNE FAVOURS THE BOLD', hint: 'Proverb · about courage' },
  ],
];
