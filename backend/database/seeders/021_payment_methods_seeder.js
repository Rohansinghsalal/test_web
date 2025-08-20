/**
 * Payment Methods Seeder
 * Seeds default payment methods for POS system
 */
'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Check if payment_methods table exists
    const tableExists = await queryInterface.showAllTables().then(tables =>
      tables.includes('payment_methods')
    );

    if (!tableExists) {
      console.log('⚠️  payment_methods table does not exist, skipping seeder');
      return;
    }

    const paymentMethods = [
      {
        name: 'Cash',
        code: 'CASH',
        type: 'cash',
        is_active: true,
        requires_reference: false,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Credit Card',
        code: 'CREDIT_CARD',
        type: 'card',
        is_active: true,
        requires_reference: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Debit Card',
        code: 'DEBIT_CARD',
        type: 'card',
        is_active: true,
        requires_reference: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'UPI',
        code: 'UPI',
        type: 'digital',
        is_active: true,
        requires_reference: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'PayTM',
        code: 'PAYTM',
        type: 'digital',
        is_active: true,
        requires_reference: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Google Pay',
        code: 'GPAY',
        type: 'digital',
        is_active: true,
        requires_reference: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'PhonePe',
        code: 'PHONEPE',
        type: 'digital',
        is_active: true,
        requires_reference: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Bank Transfer',
        code: 'BANK_TRANSFER',
        type: 'bank_transfer',
        is_active: true,
        requires_reference: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Cheque',
        code: 'CHEQUE',
        type: 'other',
        is_active: true,
        requires_reference: true,
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    // Insert payment methods one by one to handle duplicates gracefully
    for (const paymentMethod of paymentMethods) {
      try {
        // Check if payment method already exists
        const [existingMethods] = await queryInterface.sequelize.query(
          'SELECT id FROM payment_methods WHERE code = :code',
          {
            replacements: { code: paymentMethod.code },
            type: Sequelize.QueryTypes.SELECT
          }
        );

        if (existingMethods.length === 0) {
          // Insert only if it doesn't exist
          await queryInterface.bulkInsert('payment_methods', [paymentMethod], {});
          console.log(`✅ Inserted payment method: ${paymentMethod.name} (${paymentMethod.code})`);
        } else {
          console.log(`⚠️  Payment method already exists: ${paymentMethod.name} (${paymentMethod.code})`);
        }
      } catch (error) {
        console.error(`❌ Failed to insert payment method ${paymentMethod.code}:`, error.message);
        // Continue with next payment method instead of failing completely
      }
    }

    console.log('✅ Payment methods seeding completed');
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('payment_methods', null, {});
  }
};
