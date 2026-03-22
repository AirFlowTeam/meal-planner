import PDFDocument from 'pdfkit';
import path from 'path';
import fs from 'fs';
import type { AggregatedIngredient } from '../../../types/ingredients';
import type { MealPlan } from '../../../types/mealPlan';

function findCyrillicFont(bold: boolean): string | null {
  const winRoot = process.env.SystemRoot ?? 'C:\\Windows';
  const candidates = bold
    ? [
        path.join(winRoot, 'Fonts', 'arialbd.ttf'),
        path.join(winRoot, 'Fonts', 'calibrib.ttf'),
        '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
        '/usr/share/fonts/truetype/freefont/FreeSansBold.ttf',
      ]
    : [
        path.join(winRoot, 'Fonts', 'arial.ttf'),
        path.join(winRoot, 'Fonts', 'calibri.ttf'),
        '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
        '/usr/share/fonts/truetype/freefont/FreeSans.ttf',
      ];
  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

const FONT_REGULAR = findCyrillicFont(false) ?? 'Helvetica';
const FONT_BOLD    = findCyrillicFont(true)  ?? 'Helvetica-Bold';

const PAGE_LEFT   = 40;
const PAGE_RIGHT  = 555;
const PAGE_BOTTOM = 760;

function ensureSpace(doc: InstanceType<typeof PDFDocument>, needed: number) {
  if (doc.y + needed > PAGE_BOTTOM) {
    doc.addPage();
    doc.y = 40;
  }
}

function drawSectionTitle(doc: InstanceType<typeof PDFDocument>, text: string) {
  ensureSpace(doc, 30);
  doc.moveDown(0.5);
  doc.fontSize(13).font(FONT_BOLD).fillColor('#16a34a').text(text, PAGE_LEFT);
  const lineY = doc.y + 3;
  doc.moveTo(PAGE_LEFT, lineY).lineTo(PAGE_RIGHT, lineY).strokeColor('#16a34a').lineWidth(0.5).stroke();
  doc.y = lineY + 6;
  doc.fillColor('#000000');
}

function drawMealLabel(doc: InstanceType<typeof PDFDocument>, label: string) {
  ensureSpace(doc, 20);
  doc.fontSize(9).font(FONT_BOLD).fillColor('#666666').text(label.toUpperCase(), PAGE_LEFT + 10);
  doc.fillColor('#000000');
}

export function generateShoppingPdf(
  ingredients: AggregatedIngredient[],
  mealPlan: MealPlan
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // ═══════════════════════════════════════════════════════════
    // COVER HEADER
    // ═══════════════════════════════════════════════════════════
    doc
      .fontSize(24)
      .font(FONT_BOLD)
      .fillColor('#111111')
      .text('Meal Planner', { align: 'center' });
    doc.moveDown(0.3);
    doc
      .fontSize(11)
      .font(FONT_REGULAR)
      .fillColor('#666666')
      .text('Персональный план питания и список покупок', { align: 'center' });
    doc.moveDown(0.2);
    doc
      .fontSize(9)
      .fillColor('#999999')
      .text(new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }), { align: 'center' });
    doc.moveDown(0.8);

    // Nutrition summary bar
    const barY = doc.y;
    const barW = (PAGE_RIGHT - PAGE_LEFT) / 4;
    const stats = [
      { label: 'Ккал/день', value: String(mealPlan.averageDailyNutrition.calories) },
      { label: 'Белки', value: `${mealPlan.averageDailyNutrition.protein} г` },
      { label: 'Жиры', value: `${mealPlan.averageDailyNutrition.fat} г` },
      { label: 'Углеводы', value: `${mealPlan.averageDailyNutrition.carbs} г` },
    ];
    stats.forEach((s, i) => {
      const x = PAGE_LEFT + i * barW;
      doc.rect(x + 2, barY, barW - 4, 36).fill('#f0fdf4');
      doc.fontSize(16).font(FONT_BOLD).fillColor('#16a34a').text(s.value, x + 2, barY + 4, { width: barW - 4, align: 'center' });
      doc.fontSize(8).font(FONT_REGULAR).fillColor('#666666').text(s.label, x + 2, barY + 23, { width: barW - 4, align: 'center' });
    });
    doc.fillColor('#000000');
    doc.y = barY + 46;
    doc.moveDown(0.8);

    // ═══════════════════════════════════════════════════════════
    // MEAL PLAN — one section per day
    // ═══════════════════════════════════════════════════════════
    drawSectionTitle(doc, `План питания · ${mealPlan.totalDays} дней`);

    for (const day of mealPlan.days) {
      ensureSpace(doc, 50);
      doc.moveDown(0.4);

      // Day header
      const dayHeaderY = doc.y;
      doc.rect(PAGE_LEFT, dayHeaderY, PAGE_RIGHT - PAGE_LEFT, 20).fill('#16a34a');
      doc.fontSize(10).font(FONT_BOLD).fillColor('#ffffff')
        .text(`День ${day.day}`, PAGE_LEFT + 8, dayHeaderY + 5, { continued: true })
        .text(
          `   ${day.dailyNutrition.calories} ккал  |  Б ${day.dailyNutrition.protein}г  |  Ж ${day.dailyNutrition.fat}г  |  У ${day.dailyNutrition.carbs}г`,
          { align: 'right' }
        );
      doc.fillColor('#000000');
      doc.y = dayHeaderY + 24;

      const mealEntries: Array<{ label: string; meal: (typeof day.breakfast) }> = [
        { label: 'Завтрак', meal: day.breakfast },
        { label: 'Обед', meal: day.lunch },
        { label: 'Ужин', meal: day.dinner },
        ...day.snacks.map((snack, i) => ({
          label: day.snacks.length > 1 ? `Перекус ${i + 1}` : 'Перекус',
          meal: snack,
        })),
      ];

      for (const { label, meal } of mealEntries) {
        ensureSpace(doc, 38);

        // Meal type label
        drawMealLabel(doc, label);

        // Meal name
        ensureSpace(doc, 14);
        doc.fontSize(10).font(FONT_BOLD).fillColor('#111111').text(meal.name, PAGE_LEFT + 10);

        // Nutrition micro-line
        ensureSpace(doc, 11);
        doc.fontSize(8).font(FONT_REGULAR).fillColor('#999999')
          .text(
            `${meal.nutrition.calories} ккал · Б${meal.nutrition.protein}г · Ж${meal.nutrition.fat}г · У${meal.nutrition.carbs}г`,
            PAGE_LEFT + 10
          );

        // Ingredients
        ensureSpace(doc, 11);
        const ingLine = meal.ingredients.map((ing) => `${ing.name} ${ing.weightGrams}г`).join(', ');
        doc.fontSize(8).font(FONT_REGULAR).fillColor('#555555').text(ingLine, PAGE_LEFT + 10, doc.y, { width: PAGE_RIGHT - PAGE_LEFT - 20 });
        doc.moveDown(0.5);
      }
    }

    // ═══════════════════════════════════════════════════════════
    // SHOPPING LIST
    // ═══════════════════════════════════════════════════════════
    doc.addPage();
    doc.y = 40;

    doc
      .fontSize(20)
      .font(FONT_BOLD)
      .fillColor('#111111')
      .text('Список покупок', { align: 'center' });
    doc.moveDown(0.3);
    doc.fontSize(9).font(FONT_REGULAR).fillColor('#999999')
      .text(`${ingredients.length} продуктов · ссылки на поиск в Пятёрочке`, { align: 'center' });
    doc.moveDown(0.8);

    // Table header
    const COL = { product: PAGE_LEFT, qty: 270, google: 360, yandex: 460 };
    const headerY = doc.y;
    doc.rect(PAGE_LEFT, headerY, PAGE_RIGHT - PAGE_LEFT, 18).fill('#f8fafc');
    doc.fontSize(9).font(FONT_BOLD).fillColor('#444444');
    doc.text('Продукт',    COL.product + 4, headerY + 4);
    doc.text('Количество', COL.qty,         headerY + 4);
    doc.text('Google',     COL.google,      headerY + 4);
    doc.text('Яндекс',     COL.yandex,      headerY + 4);
    doc.fillColor('#000000');
    doc.y = headerY + 22;

    // Rows
    doc.fontSize(9).font(FONT_REGULAR).fillColor('#000000');

    for (const item of ingredients) {
      if (doc.y > PAGE_BOTTOM) {
        doc.addPage();
        doc.y = 40;
      }

      const rowY = doc.y;
      doc.text(item.name,            COL.product + 4, rowY, { width: 215, lineBreak: false });
      doc.text(item.displayQuantity, COL.qty,         rowY, { width: 80,  lineBreak: false });

      if (item.pyaterochkaUrl) {
        doc.fillColor('#1a73e8').text('Найти', COL.google, rowY, { width: 90, lineBreak: false });
        doc.link(COL.google, rowY, 90, 12, item.pyaterochkaUrl);
        doc.fillColor('#000000');
      } else {
        doc.text('—', COL.google, rowY, { width: 90, lineBreak: false });
      }

      if (item.yandexUrl) {
        doc.fillColor('#f5a623').text('Найти', COL.yandex, rowY, { width: 90, lineBreak: false });
        doc.link(COL.yandex, rowY, 90, 12, item.yandexUrl);
        doc.fillColor('#000000');
      } else {
        doc.text('—', COL.yandex, rowY, { width: 90, lineBreak: false });
      }

      doc.y = rowY + 16;

      // Subtle row separator
      doc.moveTo(PAGE_LEFT, doc.y - 1).lineTo(PAGE_RIGHT, doc.y - 1).strokeColor('#f0f0f0').lineWidth(0.5).stroke();
    }

    doc.end();
  });
}
