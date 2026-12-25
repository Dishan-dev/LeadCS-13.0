// @ts-check
/**
 * Which question of the OC's Tally form each answer belongs to, and the id of every option there.
 * Renaming something in Tally keeps its id. A question or option that is added or replaced there has to be added here and in form.js.
 */
export const FORM_ID = 'YjGEo0';

/** @type {Record<string, { question: string, options?: Record<string, string> }>} */
export const QUESTIONS = {
  // Can we know your name?
  name: { question: '3aab6d22-c30d-4649-9c9b-a6987876e053' },
  // Which gender do you belong to?
  gender: { question: 'fe3bac51-ff10-457b-bd05-8a0925f3cd9b', options: {
    'Male': '65ac7f7d-c228-43e1-b0bf-305557ce6112',
    'Female': '46ebccb6-767d-4ec5-9298-18512ee4c411',
  } },
  // Can we get your WhatsApp contact ?
  phone: { question: 'fa4bad8b-8697-4e44-8979-827f7ceb0821' },
  // Can we get your Email?
  email: { question: '1a605b1b-d951-4262-9d98-207cc7126315' },
  // University
  university: { question: 'c0d7e9eb-534a-48e9-a8c8-56aa73dde286', options: {
    'University of Moratuwa': 'c380cbf3-ebba-481b-9409-c8cce9e5b89f',
    'Kothalawala Defence University': '3315092b-b989-42f2-b57b-faa106a4f793',
    'Horizon': '20b61b8c-1b06-46e3-95e8-b8c99c8db002',
    'SLTC': '978dcb6d-05f0-4c5c-91c7-f71e8022b10f',
  } },
  // Current Year of Study
  year: { question: 'cb38f759-37dd-45d3-8766-5f2b0be9899d', options: {
    'Expecting Entrance': '8f1079bb-4d4c-42ac-ab66-7a7c04b20998',
    'Year 1': '20724b4d-e8da-4731-bf87-d0d2293ba5c2',
    'Year 2': '0b59b21d-93b1-4d09-b659-16fb12531799',
    'Year 3': '4a9326f3-e5a1-4b87-af08-334129ff87ab',
    'Year 4': 'c17ff686-f09a-4d89-b959-9e8ed5966508',
  } },
  // Faculty
  faculty: { question: 'b06aa62e-7563-4878-a3be-0e7cbf1def0a', options: {
    'Engineering': '201ad051-9865-4ed2-819c-8e24b14567ac',
    'IT': 'adbfd021-90cc-4431-a8af-433a51549990',
    'Business': '4c82cebc-730e-4af8-8103-9bad1d086757',
    'Architecture': '1b69e8bd-e666-4f13-b34c-e65875ed61ab',
    'Medical': '715bd9f4-0817-4b97-810a-32765a434bf3',
    'ITUM': 'b6bf7e83-ba37-4cf6-9d04-fb59d56650cf',
    'Other': 'faa7a90b-ea5b-49df-b15f-1d5a8c5575bd',
  } },
  // Are you a Newbie?
  newbie: { question: '28fc1499-1b06-417b-a52f-c6d42e69b12d', options: {
    'Yes': 'a348bbee-c556-42ce-bcf3-7aca92f3f771',
    'No': '64568a24-7076-47a2-97b2-6fb8f0c6da8f',
  } },
  // Front Office Function
  foFunction: { question: '479a8d9d-f9d6-457e-9e56-59f4f985f347', options: {
    'iGV': 'af98fc34-b866-4778-989f-4d54f8676a6d',
    'iGT': 'bf4d7982-12b3-48ab-8750-f6614ccf1f32',
    'oGV': '62e860ff-a817-4790-be93-d22d5b8d3d86',
    'oGT': 'ef5db0d1-9f32-4bc7-93c5-fc1094c52888',
  } },
  // Front Office Role
  foRole: { question: 'eca0ebaa-3444-486c-9fd9-55d1d69167ed', options: {
    'Manager': '1f89a4f7-ffb2-4855-813f-55ae097dbd9a',
    'Specialist': 'dbcd683b-8cef-48e1-bf86-6b1ce00db476',
    'Team Leader': '950b308d-a1d5-4e2a-970c-0c0ef9a5673a',
    'Member': '17a3c981-2631-4684-997b-fe93ccd2b33c',
  } },
  // Back Office Function
  boFunctions: { question: 'c2402074-5b16-48e9-9711-fe46052a4c89', options: {
    'BD': '7f885fa1-4bc8-4199-8f78-7abbe5ab59bd',
    'PR and IM': '1647c836-93c5-4daf-b573-bf1852359454',
    'MKT': '5c49c22d-c41a-42db-a903-905ca9527b7b',
    'FNL': '3274c56c-d398-4fb0-a1d1-5c16af917092',
    'TM': 'e7c6d53d-cf11-4123-9be8-eaeed936c240',
    'EM': '4db06971-c1cd-44c0-8157-bcba0af72bec',
  } },
  // Back Office Role
  boRole: { question: 'a9770252-b5f6-45b2-8cf4-1c7cde70a3fe', options: {
    'Manager': 'b6973dee-ffb4-4073-a678-cf4369c757f0',
    'Specialist': '6d30859f-b647-4fb4-8fbb-5d67a1129555',
    'Team Leader': '813948ae-925a-4fdb-acfc-47fb435e2b4d',
    'Member': '4ff035c0-94c2-44ca-8565-58ffaa6ee36a',
  } },
  // Would you be interested in purchasing a merch pack?
  merch: { question: '634f0eab-9d22-4f9a-97a6-08c85ad92bd8', options: {
    'Yes': '7333f1d1-0aec-4df9-b679-4869d9a95069',
    'No': 'f74a88fe-0ac3-42ff-a00f-2de66bc62697',
    "Haven't decided yet": '1b76c3eb-d7b4-49ed-b01e-72c7c1c81a30',
  } },
  // How excited are you to join Lead CS 13.0?
  excitement: { question: 'e7950181-a445-45a2-8637-28cffc01e826', options: {
    '0': 'b7b7e970-3985-4ec1-873a-d762e980fcbb',
    '1': '5d908bcb-7345-4400-a8f1-c80bd10451c5',
    '2': '49b4c357-c2e0-449a-ac6b-8afd64f1ad5a',
    '3': '3c79b9bf-f0ef-4db8-b57f-fffba186f782',
    '4': 'b0e025f9-0835-43b0-b1d0-7865b6c7ee27',
    '5': 'f08e52f3-31d3-4ca1-b179-c345debf7c53',
    '6': '1f177aa2-3c6e-4adf-8d9b-0633ad1994c4',
    '7': '567ce90f-d2f6-4265-9718-d799db5a6580',
    '8': '7cb10834-ddd2-49c8-b5a4-b0d2356b881d',
    '9': '8ce208df-5aa3-4d3f-9be6-17f3b3e834e5',
    '10': 'e437d790-8718-4344-8556-765d92e37c5d',
  } },
  // What are your expectations from this conference?
  expectations: { question: '144820bb-0829-4d33-aada-066216deb38d' },
  // Do you have anything to be clarified?
  clarify: { question: '8cb9b04a-a4e0-4b63-8c73-56f284dc30a6' },
};

/**
 * The answers in the form Tally's own page sends them. Unanswered questions are left out.
 * @param {import('./form.js').Answers} answers
 */
export function toTally(answers) {
  /** @type {Record<string, string | string[]>} */
  const responses = {};
  for (const [field, { question, options }] of Object.entries(QUESTIONS)) {
    const given = answers[/** @type {import('./form.js').Field} */ (field)];
    if (!given.length) continue;
    responses[question] = options ? [given].flat().map((v) => options[v]) : given;
  }
  return responses;
}
