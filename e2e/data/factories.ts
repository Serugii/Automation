import { faker } from '@faker-js/faker';

export interface Customer {
  firstName: string;
  lastName: string;
  postalCode: string;
}

/**
 * Дані покупця для форми оформлення. Генератор Faker отримує фіксоване
 * початкове значення в автоматичній фікстурі seedFaker (fixtures/index.ts),
 * тому для кожного тесту дані щоразу однакові.
 *
 * Тест задає лише ті поля, що мають значення для його сценарію:
 * makeCustomer({ lastName: '' }).
 */
export function makeCustomer(overrides: Partial<Customer> = {}): Customer {
  return {
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
    postalCode: faker.location.zipCode('#####'),
    ...overrides,
  };
}

/**
 * Випадкова добірка з count різних назв товарів. Порядок і склад
 * визначаються початковим значенням генератора, тож добірка відтворювана.
 */
export function pickProducts(
  names: readonly string[],
  count: number,
): string[] {
  return faker.helpers.arrayElements([...names], count);
}
