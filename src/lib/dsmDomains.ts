export interface DsmDomainDef {
  id: string;
  label: string;
  description: string;
  suggestedFocus: string;
  referenceNote: string;
}

export const DSM_SCREENING_DOMAINS: DsmDomainDef[] = [
  {
    id: 'neurodesenvolvimento',
    label: 'Neurodesenvolvimento (visão geral)',
    description: 'Marcos globais do desenvolvimento na infância e adolescência.',
    suggestedFocus: 'Triagem inicial de marcos e sinais de alerta para investigação complementar.',
    referenceNote: 'Referência classificatória: DSM-5-TR (Transtornos do Neurodesenvolvimento).',
  },
  {
    id: 'tea',
    label: 'Transtorno do Espectro Autista',
    description: 'Comunicação social, reciprocidade e padrões restritos ou repetitivos de interesse.',
    suggestedFocus: 'Rastreamento descritivo de sinais sociais, sensoriais e comunicativos.',
    referenceNote: 'Instrumentos específicos (ex.: M-CHAT-R/F) exigem atenção às regras de faixa etária e licença.',
  },
  {
    id: 'tdah',
    label: 'Transtorno de Déficit de Atenção / Hiperatividade',
    description: 'Atenção sustentada, organização, atividade motora e autorregulação impulsiva.',
    suggestedFocus: 'Observação comparativa entre casa e escola (múltiplos informantes).',
    referenceNote: 'Referência classificatória: DSM-5-TR. Escalas validadas não devem ser reproduzidas sem autorização.',
  },
  {
    id: 'aprendizagem',
    label: 'Transtornos específicos da aprendizagem',
    description: 'Dificuldades persistentes em leitura, escrita e/ou matemática.',
    suggestedFocus: 'Identificação de indicadores de resposta à intervenção e áreas prioritárias.',
    referenceNote: 'Diferenciar dificuldade escolar transitória de indicador persistente para investigação.',
  },
  {
    id: 'comunicacao',
    label: 'Transtornos da comunicação',
    description: 'Linguagem expressiva, receptiva, fala e uso pragmático da comunicação.',
    suggestedFocus: 'Articulação recomendada com fonoaudiologia quando houver sinais consistentes.',
    referenceNote: 'Referência classificatória: DSM-5-TR.',
  },
  {
    id: 'motores',
    label: 'Transtornos motores',
    description: 'Coordenação motora global/fina, praxia e impacto funcional no cotidiano.',
    suggestedFocus: 'Observação de escrita, recorte, equilíbrio e independência motora.',
    referenceNote: 'Articulação recomendada com terapia ocupacional / psicomotricidade.',
  },
  {
    id: 'deficiencia_intelectual',
    label: 'Deficiência intelectual (funcionamento adaptativo)',
    description: 'Funções intelectuais e funcionamento adaptativo em domínios conceitual, social e prático.',
    suggestedFocus: 'Exclusivamente indicativo para encaminhamento à avaliação diagnóstica especializada.',
    referenceNote: 'Diagnóstico não é realizado por rastreamento nem por instrumentos psicopedagógicos isolados.',
  },
  {
    id: 'ansiedade',
    label: 'Transtornos de ansiedade',
    description: 'Preocupação excessiva, evitação escolar/social e reações somáticas observadas.',
    suggestedFocus: 'Registro descritivo dos gatilhos, frequência e impacto funcional.',
    referenceNote: 'Articulação recomendada com psicologia clínica / médica quando indicado.',
  },
  {
    id: 'depressivos',
    label: 'Transtornos depressivos e humor',
    description: 'Alterações persistentes de humor, interesse, energia, sono e autoestima.',
    suggestedFocus: 'Sinalização cuidadosa para avaliação clínica especializada.',
    referenceNote: 'Referência classificatória: DSM-5-TR.',
  },
  {
    id: 'outros',
    label: 'Outros domínios pertinentes',
    description: 'Aspectos sensoriais, sono, funções executivas ou comorbidades relatadas.',
    suggestedFocus: 'Documentação livre e rastreável de observações multiprofissionais.',
    referenceNote: 'Sujeito à análise clínica do profissional responsável.',
  },
];

export const CLASSIFICATION_LEVELS = [
  {
    id: 'rastreamento',
    label: '1. Rastreamento',
    description: 'Identificação inicial de sinais ou indicadores que merecem atenção ou investigação.',
  },
  {
    id: 'avaliacao_psicopedagogica',
    label: '2. Avaliação psicopedagógica',
    description: 'Investigação estruturada dos processos de aprendizagem, potencialidades e barreiras.',
  },
  {
    id: 'avaliacao_clinica',
    label: '3. Avaliação clínica especializada',
    description: 'Avaliação multiprofissional aprofundada (neurologia, psicologia, fonoaudiologia, TO etc.).',
  },
  {
    id: 'diagnostico',
    label: '4. Diagnóstico (registro documental)',
    description: 'Registro de hipótese ou diagnóstico emitido exclusivamente por profissional habilitado.',
  },
] as const;

export const RESPONDENT_LABELS: Record<string, string> = {
  professional: 'Profissional',
  guardian: 'Responsável / Família',
  teacher: 'Professor(a) / Escola',
};
