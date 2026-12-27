import type { ActivityDifficulty, PetSpecies } from '../types/saluve';

export type LanguageCode = 'en' | 'es';

export type LanguageThemeId =
  | 'colors'
  | 'numbers'
  | 'animals'
  | 'foods'
  | 'body'
  | 'greetings'
  | 'expressions'
  | 'objects'
  | 'dialogues';

export interface LanguageItem {
  id: string;
  pt: string;
  en: string;
  es: string;
  phoneticEn: string;
  phoneticEs: string;
  sentenceEn: string;
  sentenceEs: string;
  color: string;
  glyph: string;
  count?: number;
}

export interface LanguageDialogue {
  id: string;
  contextPt: string;
  speakerA: { en: string; es: string };
  blankHintPt: string;
  answer: { en: string; es: string };
  distractors: { en: string[]; es: string[] };
  glyph: string;
}

export interface LanguageThemeDef {
  id: LanguageThemeId;
  label: string;
  titleEn: string;
  titleEs: string;
  description: string;
  color: string;
  bg: string;
  items: LanguageItem[];
  dialogue: LanguageDialogue;
  question: {
    en: string;
    es: string;
    answerItemId: string;
  };
}

export const LANGUAGE_META: Record<
  LanguageCode,
  {
    code: LanguageCode;
    locale: 'en-US' | 'es-ES';
    assistantTitle: string;
    shortLabel: string;
    badge: string;
    accent: string;
    bg: string;
    greeting: string;
    praise: string[];
  }
> = {
  en: {
    code: 'en',
    locale: 'en-US',
    assistantTitle: 'Assistente de Inglês',
    shortLabel: 'Inglês (EN)',
    badge: 'EN-US',
    accent: '#3978F6',
    bg: '#EFF6FF',
    greeting: 'Hello! Let us learn English together!',
    praise: ['Great job!', 'Awesome!', 'Well done!', 'You did it!'],
  },
  es: {
    code: 'es',
    locale: 'es-ES',
    assistantTitle: 'Assistente de Espanhol',
    shortLabel: 'Espanhol (ES)',
    badge: 'ES-ES',
    accent: '#FF6F61',
    bg: '#FFF0EB',
    greeting: '¡Hola! ¡Vamos a aprender español juntos!',
    praise: ['¡Muy bien!', '¡Excelente!', '¡Genial!', '¡Lo lograste!'],
  },
};

export const LANGUAGE_THEMES: LanguageThemeDef[] = [
  {
    id: 'colors',
    label: 'Cores',
    titleEn: 'Colors of the Island',
    titleEs: 'Colores de la Isla',
    description: 'Reconheça, ouça e diga cores vivas no dia a dia.',
    color: '#FF6F61',
    bg: '#FFF0EB',
    items: [
      { id: 'red', pt: 'Vermelho', en: 'Red', es: 'Rojo', phoneticEn: 'réd', phoneticEs: 'rô-rrô', sentenceEn: 'The apple is red.', sentenceEs: 'La manzana es roja.', color: '#EF4444', glyph: 'color_dot' },
      { id: 'blue', pt: 'Azul', en: 'Blue', es: 'Azul', phoneticEn: 'blú', phoneticEs: 'a-súl', sentenceEn: 'The sky is blue.', sentenceEs: 'El cielo es azul.', color: '#3978F6', glyph: 'color_dot' },
      { id: 'yellow', pt: 'Amarelo', en: 'Yellow', es: 'Amarillo', phoneticEn: 'ié-lou', phoneticEs: 'a-ma-rí-lho', sentenceEn: 'The sun is yellow.', sentenceEs: 'El sol es amarillo.', color: '#F59E0B', glyph: 'color_dot' },
      { id: 'green', pt: 'Verde', en: 'Green', es: 'Verde', phoneticEn: 'grín', phoneticEs: 'bér-de', sentenceEn: 'The leaf is green.', sentenceEs: 'La hoja es verde.', color: '#10B981', glyph: 'color_dot' },
      { id: 'orange', pt: 'Laranja', en: 'Orange', es: 'Naranja', phoneticEn: 'ó-rendj', phoneticEs: 'na-rán-rra', sentenceEn: 'The fox is orange.', sentenceEs: 'El zorro es naranja.', color: '#FF9848', glyph: 'color_dot' },
      { id: 'purple', pt: 'Roxo', en: 'Purple', es: 'Morado', phoneticEn: 'pâr-pol', phoneticEs: 'mo-rá-do', sentenceEn: 'The flower is purple.', sentenceEs: 'La flor es morada.', color: '#9670E8', glyph: 'color_dot' },
    ],
    question: {
      en: 'Which color is the sun?',
      es: '¿De qué color es el sol?',
      answerItemId: 'yellow',
    },
    dialogue: {
      id: 'dlg_colors',
      contextPt: 'Perguntando a cor favorita',
      speakerA: { en: 'What is your favorite color?', es: '¿Cuál es tu color favorito?' },
      blankHintPt: 'Responda dizendo uma cor:',
      answer: { en: 'My favorite color is blue!', es: '¡Mi color favorito es azul!' },
      distractors: {
        en: ['Good night!', 'I see a chair.'],
        es: ['¡Buenas noches!', 'Veo una silla.'],
      },
      glyph: 'color_dot',
    },
  },
  {
    id: 'numbers',
    label: 'Números',
    titleEn: 'Counting Together',
    titleEs: 'Contamos Juntos',
    description: 'Conte elementos desenhados e associe ao som do número.',
    color: '#3978F6',
    bg: '#EFF6FF',
    items: [
      { id: 'one', pt: 'Um', en: 'One', es: 'Uno', phoneticEn: 'uân', phoneticEs: 'ú-no', sentenceEn: 'I have one star.', sentenceEs: 'Tengo una estrella.', color: '#3978F6', glyph: 'number_dots', count: 1 },
      { id: 'two', pt: 'Dois', en: 'Two', es: 'Dos', phoneticEn: 'tú', phoneticEs: 'dôs', sentenceEn: 'Two little birds.', sentenceEs: 'Dos pajaritos.', color: '#21B8A8', glyph: 'number_dots', count: 2 },
      { id: 'three', pt: 'Três', en: 'Three', es: 'Tres', phoneticEn: 'thrí', phoneticEs: 'três', sentenceEn: 'Three green leaves.', sentenceEs: 'Tres hojas verdes.', color: '#10B981', glyph: 'number_dots', count: 3 },
      { id: 'four', pt: 'Quatro', en: 'Four', es: 'Cuatro', phoneticEn: 'fór', phoneticEs: 'kuá-tro', sentenceEn: 'Four red apples.', sentenceEs: 'Cuatro manzanas rojas.', color: '#FF6F61', glyph: 'number_dots', count: 4 },
      { id: 'five', pt: 'Cinco', en: 'Five', es: 'Cinco', phoneticEn: 'fáiv', phoneticEs: 'sín-ko', sentenceEn: 'Five bright stars.', sentenceEs: 'Cinco estrellas brillantes.', color: '#FF9848', glyph: 'number_dots', count: 5 },
      { id: 'six', pt: 'Seis', en: 'Six', es: 'Seis', phoneticEn: 'síks', phoneticEs: 'sêis', sentenceEn: 'Six happy friends.', sentenceEs: 'Seis amigos felices.', color: '#9670E8', glyph: 'number_dots', count: 6 },
    ],
    question: {
      en: 'Count the dots: which one is three?',
      es: 'Cuenta los puntos: ¿cuál es tres?',
      answerItemId: 'three',
    },
    dialogue: {
      id: 'dlg_numbers',
      contextPt: 'Contando estrelas com o mascote',
      speakerA: { en: 'How many apples do you see?', es: '¿Cuántas manzanas ves?' },
      blankHintPt: 'Responda com uma quantidade:',
      answer: { en: 'I see two apples!', es: '¡Veo dos manzanas!' },
      distractors: {
        en: ['My name is Leo.', 'See you tomorrow!'],
        es: ['Me llamo Leo.', '¡Hasta mañana!'],
      },
      glyph: 'number_dots',
    },
  },
  {
    id: 'animals',
    label: 'Animais',
    titleEn: 'Animal Friends',
    titleEs: 'Amigos Animales',
    description: 'Conheça os nomes e sons dos nossos amigos da natureza.',
    color: '#21B8A8',
    bg: '#E4F8F5',
    items: [
      { id: 'fox', pt: 'Raposa', en: 'Fox', es: 'Zorro', phoneticEn: 'fóks', phoneticEs: 'sô-rrô', sentenceEn: 'The fox runs fast.', sentenceEs: 'El zorro corre rápido.', color: '#FF6F61', glyph: 'fox' },
      { id: 'turtle', pt: 'Tartaruga', en: 'Turtle', es: 'Tortuga', phoneticEn: 'târ-tol', phoneticEs: 'tor-tú-ga', sentenceEn: 'The turtle walks calmly.', sentenceEs: 'La tortuga camina con calma.', color: '#155B52', glyph: 'turtle' },
      { id: 'bird', pt: 'Pássaro', en: 'Bird', es: 'Pájaro', phoneticEn: 'bârd', phoneticEs: 'pá-rra-ro', sentenceEn: 'The bird sings.', sentenceEs: 'El pájaro canta.', color: '#3978F6', glyph: 'bird' },
      { id: 'rabbit', pt: 'Coelho', en: 'Rabbit', es: 'Conejo', phoneticEn: 'ré-bit', phoneticEs: 'ko-nê-rro', sentenceEn: 'The rabbit hops!', sentenceEs: '¡El conejo salta!', color: '#9670E8', glyph: 'rabbit' },
      { id: 'cat', pt: 'Gato', en: 'Cat', es: 'Gato', phoneticEn: 'két', phoneticEs: 'gá-to', sentenceEn: 'The cat is soft.', sentenceEs: 'El gato es suave.', color: '#FF9848', glyph: 'cat' },
      { id: 'fish', pt: 'Peixe', en: 'Fish', es: 'Pez', phoneticEn: 'físh', phoneticEs: 'pês', sentenceEn: 'The fish swims.', sentenceEs: 'El pez nada.', color: '#21B8A8', glyph: 'fish' },
    ],
    question: {
      en: 'Which animal swims in the water?',
      es: '¿Qué animal nada en el agua?',
      answerItemId: 'fish',
    },
    dialogue: {
      id: 'dlg_animals',
      contextPt: 'Conversando sobre o mascote',
      speakerA: { en: 'Which animal do you like?', es: '¿Qué animal te gusta?' },
      blankHintPt: 'Responda sobre um animal:',
      answer: { en: 'I like the turtle!', es: '¡Me gusta la tortuga!' },
      distractors: {
        en: ['Pass the cup, please.', 'It is time to sleep.'],
        es: ['Pasa el vaso, por favor.', 'Es hora de dormir.'],
      },
      glyph: 'turtle',
    },
  },
  {
    id: 'foods',
    label: 'Alimentos',
    titleEn: 'Healthy Snacks',
    titleEs: 'Comidas Ricas',
    description: 'Pratique frutas, bebidas e pedidos educados na cozinha.',
    color: '#FF9848',
    bg: '#FFF4E8',
    items: [
      { id: 'apple', pt: 'Maçã', en: 'Apple', es: 'Manzana', phoneticEn: 'é-pol', phoneticEs: 'man-sá-na', sentenceEn: 'I eat an apple.', sentenceEs: 'Como una manzana.', color: '#EF4444', glyph: 'apple' },
      { id: 'banana', pt: 'Banana', en: 'Banana', es: 'Plátano', phoneticEn: 'ba-ná-na', phoneticEs: 'plá-ta-no', sentenceEn: 'A sweet banana.', sentenceEs: 'Un plátano dulce.', color: '#F59E0B', glyph: 'banana' },
      { id: 'carrot', pt: 'Cenoura', en: 'Carrot', es: 'Zanahoria', phoneticEn: 'ké-rot', phoneticEs: 'sa-na-ô-ria', sentenceEn: 'A crunchy carrot.', sentenceEs: 'Una zanahoria crujiente.', color: '#FF9848', glyph: 'carrot' },
      { id: 'water', pt: 'Água', en: 'Water', es: 'Agua', phoneticEn: 'uó-ter', phoneticEs: 'á-gua', sentenceEn: 'Drink fresh water.', sentenceEs: 'Bebe agua fresca.', color: '#3978F6', glyph: 'water' },
      { id: 'bread', pt: 'Pão', en: 'Bread', es: 'Pan', phoneticEn: 'bréd', phoneticEs: 'pan', sentenceEn: 'Warm bread.', sentenceEs: 'Pan calientito.', color: '#B45309', glyph: 'bread' },
      { id: 'milk', pt: 'Leite', en: 'Milk', es: 'Leche', phoneticEn: 'mílk', phoneticEs: 'lê-tche', sentenceEn: 'A cup of milk.', sentenceEs: 'Un vaso de leche.', color: '#155B52', glyph: 'cup' },
    ],
    question: {
      en: 'What do we drink when we are thirsty?',
      es: '¿Qué bebemos cuando tenemos sed?',
      answerItemId: 'water',
    },
    dialogue: {
      id: 'dlg_foods',
      contextPt: 'Pedindo lanche com educação',
      speakerA: { en: 'Would you like an apple?', es: '¿Quieres una manzana?' },
      blankHintPt: 'Responda educadamente:',
      answer: { en: 'Yes, please! Thank you!', es: '¡Sí, por favor! ¡Gracias!' },
      distractors: {
        en: ['Where is the bed?', 'Look at the moon.'],
        es: ['¿Dónde está la cama?', 'Mira la luna.'],
      },
      glyph: 'apple',
    },
  },
  {
    id: 'body',
    label: 'Partes do corpo',
    titleEn: 'My Body',
    titleEs: 'Mi Cuerpo',
    description: 'Nomeie e reconheça partes do corpo em brincadeiras leves.',
    color: '#9670E8',
    bg: '#F4F0FF',
    items: [
      { id: 'eye', pt: 'Olho', en: 'Eye', es: 'Ojo', phoneticEn: 'ái', phoneticEs: 'ô-rro', sentenceEn: 'I see with my eyes.', sentenceEs: 'Veo con mis ojos.', color: '#3978F6', glyph: 'eye' },
      { id: 'hand', pt: 'Mão', en: 'Hand', es: 'Mano', phoneticEn: 'rénd', phoneticEs: 'má-no', sentenceEn: 'Wave your hand.', sentenceEs: 'Mueve tu mano.', color: '#FF6F61', glyph: 'hand' },
      { id: 'ear', pt: 'Orelha', en: 'Ear', es: 'Oreja', phoneticEn: 'ír', phoneticEs: 'o-rê-rra', sentenceEn: 'I hear with my ears.', sentenceEs: 'Escucho con mis orejas.', color: '#9670E8', glyph: 'ear' },
      { id: 'heart_b', pt: 'Coração', en: 'Heart', es: 'Corazón', phoneticEn: 'rárt', phoneticEs: 'ko-ra-són', sentenceEn: 'My happy heart.', sentenceEs: 'Mi corazón feliz.', color: '#EF4444', glyph: 'heart' },
      { id: 'smile_b', pt: 'Sorriso', en: 'Smile', es: 'Sonrisa', phoneticEn: 'smáil', phoneticEs: 'son-rí-sa', sentenceEn: 'Show a big smile.', sentenceEs: 'Muestra una gran sonrisa.', color: '#F59E0B', glyph: 'smile' },
      { id: 'foot', pt: 'Pé', en: 'Foot', es: 'Pie', phoneticEn: 'fút', phoneticEs: 'pi-ê', sentenceEn: 'Tap your foot.', sentenceEs: 'Toca el pie.', color: '#155B52', glyph: 'foot' },
    ],
    question: {
      en: 'What do we use to hear sounds?',
      es: '¿Qué usamos para escuchar sonidos?',
      answerItemId: 'ear',
    },
    dialogue: {
      id: 'dlg_body',
      contextPt: 'Brincando de apontar e sorrir',
      speakerA: { en: 'Can you wave your hand?', es: '¿Puedes saludar con la mano?' },
      blankHintPt: 'Responda com animação:',
      answer: { en: 'Yes! Look at my hand!', es: '¡Sí! ¡Mira mi mano!' },
      distractors: {
        en: ['I eat bread.', 'It is green.'],
        es: ['Como pan.', 'Es verde.'],
      },
      glyph: 'hand',
    },
  },
  {
    id: 'greetings',
    label: 'Saudações',
    titleEn: 'Hello & Thank You',
    titleEs: 'Saludos y Gracias',
    description: 'Cumprimentos gentis para usar em casa e na escola.',
    color: '#155B52',
    bg: '#E7F5F2',
    items: [
      { id: 'hello', pt: 'Olá', en: 'Hello', es: 'Hola', phoneticEn: 'rrê-lôu', phoneticEs: 'ô-la', sentenceEn: 'Hello, my friend!', sentenceEs: '¡Hola, mi amigo!', color: '#21B8A8', glyph: 'sun' },
      { id: 'morning', pt: 'Bom dia', en: 'Good morning', es: 'Buenos días', phoneticEn: 'gúd mór-ning', phoneticEs: 'buê-nos dí-as', sentenceEn: 'Good morning to you!', sentenceEs: '¡Buenos días para ti!', color: '#FF9848', glyph: 'sun' },
      { id: 'thanks', pt: 'Obrigado', en: 'Thank you', es: 'Gracias', phoneticEn: 'thénk iú', phoneticEs: 'grá-sias', sentenceEn: 'Thank you very much!', sentenceEs: '¡Muchas gracias!', color: '#FF6F61', glyph: 'heart' },
      { id: 'please', pt: 'Por favor', en: 'Please', es: 'Por favor', phoneticEn: 'plíz', phoneticEs: 'por fa-bór', sentenceEn: 'Help me, please.', sentenceEs: 'Ayúdame, por favor.', color: '#3978F6', glyph: 'hand' },
      { id: 'bye', pt: 'Tchau', en: 'Goodbye', es: 'Adiós', phoneticEn: 'gúd-bái', phoneticEs: 'a-diós', sentenceEn: 'Goodbye, see you soon!', sentenceEs: '¡Adiós, hasta pronto!', color: '#9670E8', glyph: 'moon' },
      { id: 'night', pt: 'Boa noite', en: 'Good night', es: 'Buenas noches', phoneticEn: 'gúd náit', phoneticEs: 'buê-nas nô-tches', sentenceEn: 'Good night, sleep well.', sentenceEs: 'Buenas noches, duerme bien.', color: '#123F46', glyph: 'moon' },
    ],
    question: {
      en: 'What do we say when we wake up?',
      es: '¿Qué decimos cuando despertamos?',
      answerItemId: 'morning',
    },
    dialogue: {
      id: 'dlg_greetings',
      contextPt: 'Encontrando um amigo de manhã',
      speakerA: { en: 'Good morning! How are you?', es: '¡Buenos días! ¿Cómo estás?' },
      blankHintPt: 'Responda ao cumprimento:',
      answer: { en: 'Good morning! I am happy!', es: '¡Buenos días! ¡Estoy feliz!' },
      distractors: {
        en: ['Four carrots.', 'Purple bed.'],
        es: ['Cuatro zanahorias.', 'Cama morada.'],
      },
      glyph: 'sun',
    },
  },
  {
    id: 'expressions',
    label: 'Expressões cotidianas',
    titleEn: 'Everyday Phrases',
    titleEs: 'Expresiones Diarias',
    description: 'Frases curtas úteis para expressar vontades e sentimentos.',
    color: '#65A30D',
    bg: '#F4FCE3',
    items: [
      { id: 'happy_e', pt: 'Estou feliz', en: 'I am happy', es: 'Estoy feliz', phoneticEn: 'ái ém ré-pi', phoneticEs: 'es-tôi fe-lís', sentenceEn: 'I am happy today!', sentenceEs: '¡Estoy feliz hoy!', color: '#65A30D', glyph: 'smile' },
      { id: 'play_e', pt: 'Vamos brincar', en: 'Let us play', es: 'Vamos a jugar', phoneticEn: 'lét âs plêi', phoneticEs: 'bá-mos a rru-gár', sentenceEn: 'Let us play together!', sentenceEs: '¡Vamos a jugar juntos!', color: '#FF6F61', glyph: 'ball' },
      { id: 'like_e', pt: 'Eu gosto', en: 'I like it', es: 'Me gusta', phoneticEn: 'ái láik it', phoneticEs: 'mê gús-ta', sentenceEn: 'I like this game!', sentenceEs: '¡Me gusta este juego!', color: '#3978F6', glyph: 'heart' },
      { id: 'slow_e', pt: 'Mais devagar', en: 'Slower, please', es: 'Más despacio', phoneticEn: 'slôu-er plíz', phoneticEs: 'más des-pá-sio', sentenceEn: 'Speak slower, please.', sentenceEs: 'Habla más despacio.', color: '#21B8A8', glyph: 'turtle' },
      { id: 'help_e', pt: 'Preciso de ajuda', en: 'Help me', es: 'Ayúdame', phoneticEn: 'rrélp mí', phoneticEs: 'a-iú-da-me', sentenceEn: 'Help me, please.', sentenceEs: 'Ayúdame, por favor.', color: '#FF9848', glyph: 'hand' },
      { id: 'ready_e', pt: 'Estou pronto', en: 'I am ready', es: 'Estoy listo', phoneticEn: 'ái ém ré-di', phoneticEs: 'es-tôi lís-to', sentenceEn: 'I am ready to go!', sentenceEs: '¡Estoy listo para ir!', color: '#9670E8', glyph: 'star' },
    ],
    question: {
      en: 'What do you say to invite a friend to play?',
      es: '¿Qué dices para invitar a jugar?',
      answerItemId: 'play_e',
    },
    dialogue: {
      id: 'dlg_expr',
      contextPt: 'Pedindo para ir com calma',
      speakerA: { en: 'Are you ready for the game?', es: '¿Estás listo para el juego?' },
      blankHintPt: 'Responda contando como está:',
      answer: { en: 'Yes, I am ready!', es: '¡Sí, estoy listo!' },
      distractors: {
        en: ['Blue fish.', 'Green chair.'],
        es: ['Pez azul.', 'Silla verde.'],
      },
      glyph: 'star',
    },
  },
  {
    id: 'objects',
    label: 'Objetos do ambiente',
    titleEn: 'Around the Room',
    titleEs: 'Objetos de la Casa',
    description: 'Identifique móveis e objetos dos cômodos do mascote.',
    color: '#0EA5E9',
    bg: '#E0F2FE',
    items: [
      { id: 'bed', pt: 'Cama', en: 'Bed', es: 'Cama', phoneticEn: 'béd', phoneticEs: 'ká-ma', sentenceEn: 'A cozy bed.', sentenceEs: 'Una cama cómoda.', color: '#9670E8', glyph: 'bed' },
      { id: 'ball', pt: 'Bola', en: 'Ball', es: 'Pelota', phoneticEn: 'ból', phoneticEs: 'pe-lô-ta', sentenceEn: 'Throw the ball.', sentenceEs: 'Lanza la pelota.', color: '#FF6F61', glyph: 'ball' },
      { id: 'book', pt: 'Livro', en: 'Book', es: 'Libro', phoneticEn: 'búk', phoneticEs: 'lí-bro', sentenceEn: 'Read a book.', sentenceEs: 'Lee un libro.', color: '#3978F6', glyph: 'book' },
      { id: 'cup', pt: 'Copo', en: 'Cup', es: 'Vaso', phoneticEn: 'kâp', phoneticEs: 'bá-so', sentenceEn: 'A clean cup.', sentenceEs: 'Un vaso limpio.', color: '#21B8A8', glyph: 'cup' },
      { id: 'chair', pt: 'Cadeira', en: 'Chair', es: 'Silla', phoneticEn: 'tchér', phoneticEs: 'sí-lha', sentenceEn: 'Sit on the chair.', sentenceEs: 'Siéntate en la silla.', color: '#FF9848', glyph: 'chair' },
      { id: 'lamp', pt: 'Abajur', en: 'Lamp', es: 'Lámpara', phoneticEn: 'lémp', phoneticEs: 'lám-pa-ra', sentenceEn: 'Turn on the lamp.', sentenceEs: 'Enciende la lámpara.', color: '#F59E0B', glyph: 'lamp' },
    ],
    question: {
      en: 'Which object do we read?',
      es: '¿Qué objeto leemos?',
      answerItemId: 'book',
    },
    dialogue: {
      id: 'dlg_objects',
      contextPt: 'Organizando a sala de jogos',
      speakerA: { en: 'Where is the ball?', es: '¿Dónde está la pelota?' },
      blankHintPt: 'Responda indicando o objeto:',
      answer: { en: 'The ball is near the chair!', es: '¡La pelota está cerca de la silla!' },
      distractors: {
        en: ['Good morning!', 'I am five.'],
        es: ['¡Buenos días!', 'Tengo cinco.'],
      },
      glyph: 'ball',
    },
  },
  {
    id: 'dialogues',
    label: 'Pequenos diálogos',
    titleEn: 'Little Conversations',
    titleEs: 'Pequeños Diálogos',
    description: 'Mini conversas cotidianas para praticar escuta e resposta.',
    color: '#D97706',
    bg: '#FEF3C7',
    items: [
      { id: 'd_name', pt: 'Qual seu nome?', en: 'What is your name?', es: '¿Cómo te llamas?', phoneticEn: 'uót iz iór nêim', phoneticEs: 'kô-mo tê lhá-mas', sentenceEn: 'My name is Saluve.', sentenceEs: 'Me llamo Saluve.', color: '#3978F6', glyph: 'chat' },
      { id: 'd_how', pt: 'Tudo bem?', en: 'How are you?', es: '¿Cómo estás?', phoneticEn: 'rráu ár iú', phoneticEs: 'kô-mo es-tás', sentenceEn: 'I am fine, thank you!', sentenceEs: '¡Estoy bien, gracias!', color: '#21B8A8', glyph: 'smile' },
      { id: 'd_share', pt: 'Quer brincar?', en: 'Want to play?', es: '¿Quieres jugar?', phoneticEn: 'uónt tú plêi', phoneticEs: 'kiê-res rru-gár', sentenceEn: 'Yes, let us play!', sentenceEs: '¡Sí, vamos a jugar!', color: '#FF6F61', glyph: 'ball' },
      { id: 'd_water', pt: 'Água, por favor', en: 'Water, please', es: 'Agua, por favor', phoneticEn: 'uó-ter plíz', phoneticEs: 'á-gua por fa-bór', sentenceEn: 'Here is your water!', sentenceEs: '¡Aquí está tu agua!', color: '#0EA5E9', glyph: 'water' },
      { id: 'd_thanks', pt: 'De nada', en: 'You are welcome', es: 'De nada', phoneticEn: 'iú ár uél-kom', phoneticEs: 'dê ná-da', sentenceEn: 'Thank you! You are welcome!', sentenceEs: '¡Gracias! ¡De nada!', color: '#65A30D', glyph: 'heart' },
      { id: 'd_sleep', pt: 'Hora de descansar', en: 'Time to rest', es: 'Hora de descansar', phoneticEn: 'táim tú rést', phoneticEs: 'ô-ra dê des-kan-sár', sentenceEn: 'Good night, friend.', sentenceEs: 'Buenas noches, amigo.', color: '#9670E8', glyph: 'moon' },
    ],
    question: {
      en: 'What is a polite answer to "Thank you"?',
      es: '¿Qué respondemos a "Gracias"?',
      answerItemId: 'd_thanks',
    },
    dialogue: {
      id: 'dlg_conv',
      contextPt: 'Primeiro encontro na ilha',
      speakerA: { en: 'Hello! What is your name?', es: '¡Hola! ¿Cómo te llamas?' },
      blankHintPt: 'Escolha a melhor resposta:',
      answer: { en: 'Hello! Nice to meet you!', es: '¡Hola! ¡Mucho gusto!' },
      distractors: {
        en: ['Red apple.', 'Turn on the lamp.'],
        es: ['Manzana roja.', 'Enciende la lámpara.'],
      },
      glyph: 'chat',
    },
  },
];

export function itemWord(item: LanguageItem, lang: LanguageCode): string {
  return lang === 'en' ? item.en : item.es;
}

export function itemPhonetic(item: LanguageItem, lang: LanguageCode): string {
  return lang === 'en' ? item.phoneticEn : item.phoneticEs;
}

export function itemSentence(item: LanguageItem, lang: LanguageCode): string {
  return lang === 'en' ? item.sentenceEn : item.sentenceEs;
}

export function difficultyWordCount(d: ActivityDifficulty): number {
  return d === 'desafiador' ? 6 : d === 'medio' ? 5 : 4;
}

/**
 * Pronúncia real via speechSynthesis no idioma alvo (en-US / es-ES).
 * Seleciona a melhor voz disponível e permite repetir e ajustar velocidade livremente.
 */
export function speakInLanguage(
  text: string,
  lang: LanguageCode,
  options: { rate?: number; volume?: number; enabled?: boolean } = {}
): void {
  if (options.enabled === false || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  const locale = LANGUAGE_META[lang].locale;
  try {
    const clean = text.replace(/[^\p{L}\p{N}\s.,!?¡¿'’-]/gu, '').trim();
    if (!clean) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(clean);
    utt.lang = locale;
    utt.rate = Math.max(0.55, Math.min(1.2, options.rate ?? 0.85));
    utt.volume = Math.max(0.1, Math.min(1, options.volume ?? 0.9));

    const voices = window.speechSynthesis.getVoices?.() || [];
    const exact = voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase());
    const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(lang));
    if (exact) utt.voice = exact;
    else if (prefix) utt.voice = prefix;

    window.speechSynthesis.speak(utt);
  } catch {
    // Graceful fallback if speech synthesis is blocked
  }
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

export function startOralRecognition(
  lang: LanguageCode,
  handlers: {
    onResult: (transcript: string) => void;
    onError: (reason: string) => void;
    onEnd: () => void;
  }
): () => void {
  if (!isSpeechRecognitionSupported()) {
    handlers.onError('unsupported');
    handlers.onEnd();
    return () => {};
  }
  try {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      handlers.onError('unsupported');
      handlers.onEnd();
      return () => {};
    }
    const rec = new Ctor();
    rec.lang = LANGUAGE_META[lang].locale;
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    rec.onresult = (event) => {
      const first = event.results?.[0]?.[0]?.transcript || '';
      handlers.onResult(first);
    };
    rec.onerror = (event) => {
      handlers.onError(event.error || 'error');
    };
    rec.onend = () => {
      handlers.onEnd();
    };
    rec.start();
    return () => {
      try {
        rec.stop();
      } catch {
        // ignore stop errors
      }
    };
  } catch {
    handlers.onError('exception');
    handlers.onEnd();
    return () => {};
  }
}

export function evaluateSpokenAttempt(transcript: string, target: string): {
  matched: boolean;
  score: number;
} {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, '')
      .trim();

  const a = norm(transcript);
  const b = norm(target);
  if (!a || !b) return { matched: false, score: 0 };
  if (a === b || a.includes(b) || b.includes(a)) return { matched: true, score: 100 };

  const aWords = new Set(a.split(/\s+/));
  const bWords = b.split(/\s+/);
  let overlap = 0;
  for (const w of bWords) {
    if (aWords.has(w)) overlap++;
  }
  const ratio = overlap / Math.max(1, bWords.length);
  return { matched: ratio >= 0.5, score: Math.round(ratio * 100) };
}

export function speciesVoiceNote(species: PetSpecies, lang: LanguageCode): string {
  const base =
    lang === 'en'
      ? 'Ouça com calma e repita comigo!'
      : 'Escucha con calma y repite conmigo!';
  if (species === 'turtle') return lang === 'en' ? 'No rush — listen and repeat!' : 'Sin prisa — ¡escucha y repite!';
  if (species === 'bird') return lang === 'en' ? 'Sing the word with me!' : '¡Canta la palabra conmigo!';
  return base;
}
