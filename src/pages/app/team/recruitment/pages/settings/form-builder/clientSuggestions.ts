import { LangCode, Suggestion } from '@/pages/app/team/recruitment/types/formFields';

// Localized seed data, not UI copy: labels are stored as the created field's
// per-language translations, so they live here instead of the i18n files.
export const CLIENT_SUGGESTIONS: Suggestion[] = [
  {
    name: 'available_days',
    type: 'multiselect',
    options: ['Weekdays', 'Evenings', 'Weekends', 'Nights'],
    labels: {
      en: 'Which days/shifts can you work?',
      fr: 'Quels jours/créneaux pouvez-vous travailler ?',
      nl: 'Welke dagen/shifts kunt u werken?',
      es: '¿Qué días/turnos puede trabajar?',
    },
  },
  {
    name: 'commute_distance',
    type: 'text',
    labels: {
      en: 'How would you commute / are you within travel distance?',
      fr: 'Comment vous déplaceriez-vous / êtes-vous à distance raisonnable ?',
      nl: 'Hoe zou u pendelen / woont u binnen redelijke reisafstand?',
      es: '¿Cómo se desplazaría / está dentro de la distancia de viaje?',
    },
  },
  {
    name: 'legal_right_to_work',
    type: 'checkbox',
    labels: {
      en: 'Do you have the legal right to work here?',
      fr: 'Avez-vous le droit légal de travailler ici ?',
      nl: 'Hebt u het wettelijke recht om hier te werken?',
      es: '¿Tiene derecho legal a trabajar aquí?',
    },
  },
  {
    name: 'interest_reason',
    type: 'textarea',
    labels: {
      en: 'Briefly, why are you interested in this role?',
      fr: 'En bref, pourquoi ce poste vous intéresse-t-il ?',
      nl: 'Waarom bent u, kort gezegd, geïnteresseerd in deze functie?',
      es: 'Brevemente, ¿por qué le interesa este puesto?',
    },
  },
  {
    name: 'salary_expectation',
    type: 'number',
    labels: {
      en: 'Salary expectation',
      fr: 'Prétentions salariales',
      nl: 'Salarisverwachting',
      es: 'Expectativa salarial',
    },
  },
  {
    name: 'linkedin_url',
    type: 'text',
    labels: {
      en: 'LinkedIn / portfolio URL',
      fr: 'URL LinkedIn / portfolio',
      nl: 'LinkedIn-/portfolio-URL',
      es: 'URL de LinkedIn / portafolio',
    },
  },
];
