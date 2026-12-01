export const cardIds = ['weekend', 'evening', 'memory', 'surprise', 'trip', 'freeTime'] as const;
export type CardId = typeof cardIds[number];
export type Card = { question: string; answers: [string, string, string] };
export const cards: Record<'fr' | 'en', Record<CardId, Card>> = {
  fr: {
    weekend: { question: 'Pour un week-end ensemble, tu choisis…', answers: ['Une maison au bord du lac', 'Un chalet à la montagne', 'Une cabane dans la forêt'] },
    evening: { question: 'Pour notre prochaine soirée, tu préfères…', answers: ['Revivre une soirée mémorable', 'Improviser une nouvelle aventure', 'Préparer une surprise au groupe'] },
    memory: { question: 'Quel souvenir aimerais-tu revivre ?', answers: ['Une soirée de fous rires', 'Une aventure imprévue', 'Une longue discussion entre amis'] },
    surprise: { question: 'Pour fêter une bonne nouvelle, tu choisis…', answers: ['Un repas dans un endroit familier', 'Une sortie dans un nouvel endroit', 'Une soirée surprise à la maison'] },
    trip: { question: 'Pour organiser un voyage, tu préfères…', answers: ['Prévoir les grandes étapes', 'Choisir un lieu et improviser', 'Décider ensemble au fur et à mesure'] },
    freeTime: { question: 'Si vous avez une heure libre ensemble…', answers: ['Marcher et discuter', 'Vous poser autour d’un café', 'Découvrir un endroit inconnu'] }
  },
  en: {
    weekend: { question: 'For a weekend together, you choose…', answers: ['A house by the lake', 'A chalet in the mountains', 'A cabin in the woods'] },
    evening: { question: 'For our next evening together, you prefer…', answers: ['Reliving a memorable night', 'Improvising a new adventure', 'Preparing a surprise for the group'] },
    memory: { question: 'Which memory would you relive?', answers: ['An evening full of laughter', 'An unexpected adventure', 'A long conversation with friends'] },
    surprise: { question: 'To celebrate good news, you choose…', answers: ['A meal somewhere familiar', 'Going somewhere new', 'A surprise party at home'] },
    trip: { question: 'When planning a trip, you prefer…', answers: ['Planning the main steps', 'Picking a place and improvising', 'Deciding together along the way'] },
    freeTime: { question: 'With an hour to spend together…', answers: ['Walk and talk', 'Sit down for coffee', 'Discover somewhere new'] }
  }
};
