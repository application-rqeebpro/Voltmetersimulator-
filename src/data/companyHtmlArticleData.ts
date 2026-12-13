import { PLATFORM_SERVICES } from './platformServicesData';

export interface HtmlArticleOptions {
  mode: 'embed' | 'full_page';
  includeStyles: boolean;
  includePricing: boolean;
  includePortfolioCta: boolean;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const SCOPED_ARTICLE_CSS = `<style>
  .rqeeb-engaseel-article {
    direction: rtl;
    text-align: right;
    font-family: 'Cairo', 'Tajawal', 'Segoe UI', Tahoma, sans-serif;
    color: #0f172a;
    background: #ffffff;
    max-width: 980px;
    margin: 0 auto;
    line-height: 1.85;
    font-size: 16px;
  }
  .rqeeb-engaseel-article * {
    box-sizing: border-box;
  }
  .rqeeb-hero {
    background: linear-gradient(135deg, #040d21 0%, #0b2256 60%, #073b6b 100%);
    color: #ffffff;
    padding: 40px 32px;
    border-radius: 20px;
    margin-bottom: 32px;
    border: 1px solid rgba(56, 189, 248, 0.35);
  }
  .rqeeb-kicker {
    display: inline-block;
    font-size: 13px;
    font-weight: 700;
    color: #fbbf24;
    margin-bottom: 12px;
    letter-spacing: 0.2px;
  }
  .rqeeb-hero h1 {
    margin: 0 0 14px 0;
    font-size: clamp(24px, 3.6vw, 34px);
    line-height: 1.4;
    font-weight: 900;
    color: #ffffff;
  }
  .rqeeb-hero p {
    margin: 0 0 22px 0;
    color: #e2e8f0;
    font-size: 16px;
    max-width: 780px;
  }
  .rqeeb-cta-row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  .rqeeb-btn-primary {
    display: inline-block;
    background: #f59e0b;
    color: #040915 !important;
    text-decoration: none;
    font-weight: 800;
    font-size: 14px;
    padding: 12px 22px;
    border-radius: 12px;
  }
  .rqeeb-btn-secondary {
    display: inline-block;
    background: rgba(255, 255, 255, 0.12);
    color: #ffffff !important;
    border: 1px solid rgba(255, 255, 255, 0.32);
    text-decoration: none;
    font-weight: 700;
    font-size: 14px;
    padding: 12px 22px;
    border-radius: 12px;
  }
  .rqeeb-stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 14px;
    margin: 24px 0 34px 0;
  }
  .rqeeb-stat-box {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 14px;
    padding: 18px;
  }
  .rqeeb-stat-num {
    display: block;
    font-size: 24px;
    font-weight: 900;
    color: #0055ea;
    margin-bottom: 4px;
  }
  .rqeeb-stat-label {
    font-size: 13px;
    color: #475569;
    font-weight: 600;
  }
  .rqeeb-section {
    margin-bottom: 34px;
  }
  .rqeeb-section h2 {
    font-size: 22px;
    font-weight: 900;
    color: #0b2256;
    margin: 0 0 12px 0;
    padding-bottom: 8px;
    border-bottom: 2px solid #e2e8f0;
  }
  .rqeeb-section p {
    margin: 0 0 14px 0;
    color: #334155;
  }
  .rqeeb-services-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
    gap: 16px;
    margin-top: 18px;
  }
  .rqeeb-service-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 16px;
    padding: 18px;
  }
  .rqeeb-service-meta {
    font-size: 12px;
    font-weight: 700;
    color: #0284c7;
    margin-bottom: 6px;
  }
  .rqeeb-service-card h3 {
    margin: 0 0 8px 0;
    font-size: 17px;
    font-weight: 800;
    color: #0f172a;
  }
  .rqeeb-service-card p {
    margin: 0 0 10px 0;
    font-size: 14px;
    color: #475569;
    line-height: 1.7;
  }
  .rqeeb-service-list {
    margin: 0;
    padding-right: 18px;
    font-size: 13px;
    color: #334155;
  }
  .rqeeb-service-list li {
    margin-bottom: 4px;
  }
  .rqeeb-tech-table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 14px;
    font-size: 14px;
  }
  .rqeeb-tech-table th,
  .rqeeb-tech-table td {
    border: 1px solid #e2e8f0;
    padding: 12px 14px;
    text-align: right;
  }
  .rqeeb-tech-table th {
    background: #f1f5f9;
    color: #0f172a;
    font-weight: 800;
  }
  .rqeeb-pricing-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 16px;
    margin-top: 16px;
  }
  .rqeeb-plan-card {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 16px;
    padding: 20px;
  }
  .rqeeb-plan-card.featured {
    background: #eff6ff;
    border-color: #2563eb;
  }
  .rqeeb-plan-price {
    font-size: 24px;
    font-weight: 900;
    color: #0055ea;
    margin: 8px 0;
  }
  .rqeeb-agency-footer {
    background: #0f172a;
    color: #f8fafc;
    border-radius: 20px;
    padding: 30px 28px;
    margin-top: 36px;
  }
  .rqeeb-agency-footer h2 {
    color: #fbbf24;
    border-bottom-color: rgba(255, 255, 255, 0.14);
    margin-top: 0;
  }
  .rqeeb-agency-footer p {
    color: #cbd5e1;
  }
  @media (max-width: 640px) {
    .rqeeb-hero { padding: 28px 20px; }
    .rqeeb-agency-footer { padding: 24px 18px; }
  }
</style>`;

export function buildCompanyHtmlArticle(options: HtmlArticleOptions): string {
  const servicesCardsHtml = PLATFORM_SERVICES.map(
    (svc, idx) => `    <div class="rqeeb-service-card">
      <div class="rqeeb-service-meta">${String(idx + 1).padStart(2, '0')} · ${escapeHtml(svc.badge)} · ${escapeHtml(svc.englishTag)}</div>
      <h3>${escapeHtml(svc.title)}</h3>
      <p>${escapeHtml(svc.detailedExplanation)}</p>
      <ul class="rqeeb-service-list">
${svc.highlights.map((h) => `        <li>${escapeHtml(h)}</li>`).join('\n')}
      </ul>
    </div>`
  ).join('\n');

  const pricingSectionHtml = options.includePricing
    ? `
  <section class="rqeeb-section">
    <h2>خطط الاشتراك والوصول الطلابي الميسر في اليمن</h2>
    <p>صُممت باقات المنصة لتناسب ميزانية الطالب الجامعي في اليمن، مع إتاحة تجربة عملية مفتوحة قبل التفعيل:</p>
    <div class="rqeeb-pricing-grid">
      <div class="rqeeb-plan-card">
        <h3>التجربة المجانية الشاملة</h3>
        <div class="rqeeb-plan-price">مجاناً — 24 ساعة</div>
        <p>دخول فوري لجميع المختبرات الـ 14 والمعامل ثلاثية الأبعاد لاختبار الكفاءة قبل الاشتراك.</p>
      </div>
      <div class="rqeeb-plan-card featured">
        <h3>باقة الفصل الدراسي (الترم)</h3>
        <div class="rqeeb-plan-price">5,000 ريال يمني</div>
        <p>تشمل جميع المختبرات، حفظ المشاريع، تقارير PDF باسم الجامعة، واستشارات المشرف الذكي طوال الترم.</p>
      </div>
      <div class="rqeeb-plan-card">
        <h3>الباقة السنوية المتكاملة</h3>
        <div class="rqeeb-plan-price">8,000 ريال يمني</div>
        <p>تغطية كاملة لسنة دراسية كاملة تشمل كافة التحديثات والمختبرات الجديدة ودعم مشاريع التخرج.</p>
      </div>
    </div>
  </section>`
    : '';

  const portfolioFooterHtml = options.includePortfolioCta
    ? `
  <footer class="rqeeb-agency-footer">
    <h2>منصة المختبرات والمعامل الذكيه في اليمن — أحد أعمال شركة رقيب برو</h2>
    <p>
      تم تصميم وتطوير وإطلاق <strong>منصة المختبرات والمعامل الذكيه في اليمن (engaseel-lab.online)</strong>
      من قِبل فريق <strong>شركة رقيب برو للبرمجة والتسويق الرقمي (rqeebpro.online)</strong>، كجزء من التزامنا
      ببناء منصات تعليمية وهندسية ذكية تخدم السوق اليمني والعربي بأعلى معايير الأداء وتجربة المستخدم والسيو.
    </p>
    <p>
      هل تبحث عن بناء منصة تعليمية، نظام ويب متكامل، محاكاة تفاعلية، أو حملة تسويق رقمي احترافية لمشروعك أو مؤسستك؟
      فريق رقيب برو جاهز لتحويل فكرتك إلى منتج رقمي متكامل.
    </p>
    <div class="rqeeb-cta-row">
      <a class="rqeeb-btn-primary" href="https://rqeebpro.online" target="_blank" rel="noopener noreferrer">زيارة شركة رقيب برو — rqeebpro.online</a>
      <a class="rqeeb-btn-secondary" href="https://engaseel-lab.online" target="_blank" rel="noopener noreferrer">تجربة منصة المختبرات — engaseel-lab.online</a>
      <a class="rqeeb-btn-secondary" href="https://wa.me/967785500075" target="_blank" rel="noopener noreferrer">تواصل مباشر عبر واتساب: 785500075</a>
    </div>
  </footer>`
    : '';

  const articleBody = `<article class="rqeeb-engaseel-article" dir="rtl" lang="ar">
  <header class="rqeeb-hero">
    <span class="rqeeb-kicker">أحد أبرز أعمال شركة رقيب برو للبرمجة والتسويق الرقمي · rqeebpro.online</span>
    <h1>المختبرات والمعامل الذكيه في اليمن: أول منصة محاكاة هندسية ثلاثية الأبعاد لطلاب الميكاترونكس والكهرباء</h1>
    <p>
      نستعرض في هذا المقال التوثيقي المتكامل مشروع <strong>منصة المختبرات والمعامل الذكيه في اليمن</strong>
      (<a href="https://engaseel-lab.online" style="color:#38bdf8;font-weight:700;" target="_blank" rel="noopener noreferrer">engaseel-lab.online</a>)،
      والذي طوّرته <strong>شركة رقيب برو للبرمجة والتسويق الرقمي</strong> لتوفير بيئة معملية سحابية متكاملة تحاكي الدوائر الإلكترونية،
      الروبوتات ثلاثية الأبعاد، أنظمة التحكم الآلي، والأتمتة الصناعية لطلاب الجامعات اليمنية من السنة الأولى حتى التخرج.
    </p>
    <div class="rqeeb-cta-row">
      <a class="rqeeb-btn-primary" href="https://engaseel-lab.online" target="_blank" rel="noopener noreferrer">دخول المنصة وتجربة 24 ساعة مجاناً</a>
      <a class="rqeeb-btn-secondary" href="https://rqeebpro.online" target="_blank" rel="noopener noreferrer">موقع الشركة المطوّرة: rqeebpro.online</a>
    </div>
  </header>

  <div class="rqeeb-stats-grid">
    <div class="rqeeb-stat-box">
      <span class="rqeeb-stat-num">14 مختبراً</span>
      <span class="rqeeb-stat-label">معمل وأداة هندسية تفاعلية في حساب واحد</span>
    </div>
    <div class="rqeeb-stat-box">
      <span class="rqeeb-stat-num">3D + SPICE</span>
      <span class="rqeeb-stat-label">محاكاة ثلاثية الأبعاد وتحليل دوائر لحظي</span>
    </div>
    <div class="rqeeb-stat-box">
      <span class="rqeeb-stat-num">5 سنوات</span>
      <span class="rqeeb-stat-label">خريطة أكاديمية متوافقة مع جامعات اليمن</span>
    </div>
    <div class="rqeeb-stat-box">
      <span class="rqeeb-stat-num">24 ساعة</span>
      <span class="rqeeb-stat-label">تجربة مجانية مفتوحة فور التسجيل</span>
    </div>
  </div>

  <section class="rqeeb-section">
    <h2>لماذا أطلقت شركة رقيب برو منصة المختبرات والمعامل الذكيه في اليمن؟</h2>
    <p>
      يواجه طلاب كليات الهندسة والعلوم والتكنولوجيا في اليمن تحدياً عملياً متكرراً يتمثل في ارتفاع أسعار القطع الإلكترونية،
      وقلة الأجهزة المخبرية المتاحة مقارنة بأعداد الطلاب، ومخاطر تلف المقاومات واللوحات الإلكترونية أثناء التجارب الأولى.
    </p>
    <p>
      انطلاقاً من خبرة <strong>شركة رقيب برو للبرمجة والتسويق الرقمي (rqeebpro.online)</strong> في هندسة البرمجيات والمنصات التعليمية التفاعلية،
      تم بناء منصة سحابية سريعة تعمل بسلاسة من الهاتف الجوال والكمبيوتر، وتضع بين يدي الطالب 14 مختبراً ومعمل محاكاة متقدماً
      تغطي كافة مراحل الدراسة الهندسية مع حفظ تلقائي لتقدم الطالب وتصدير تقارير معملية رسمية بصيغة PDF.
    </p>
  </section>

  <section class="rqeeb-section">
    <h2>دليل الخدمات والمختبرات الـ 14 داخل المنصة</h2>
    <p>تعتمد المنصة على واجهة بطاقات مربعة حديثة تمنع التشتت وتسمح للطالب بالانتقال السريع بين كل معمل وأداة قياس:</p>
    <div class="rqeeb-services-grid">
${servicesCardsHtml}
    </div>
  </section>

  <section class="rqeeb-section">
    <h2>البنية التقنية والابتكار البرمجي خلف المشروع</h2>
    <p>
      يعكس هذا المشروع القدرات المتقدمة لفريق <strong>رقيب برو للبرمجة والتسويق الرقمي</strong> في دمج الرسوميات ثلاثية الأبعاد،
      المحاكاة الفيزيائية والكهربائية، والذكاء الاصطناعي داخل تطبيق ويب عربي متكامل وسريع الأرشفة:
    </p>
    <table class="rqeeb-tech-table">
      <thead>
        <tr>
          <th>المحور التقني</th>
          <th>التقنية والتنفيذ البرمجي</th>
          <th>الفائدة المباشرة للطالب والمنصة</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>المحاكاة ثلاثية الأبعاد (3D Labs)</td>
          <td>محرك Three.js و React Three Fiber مع محرر أكواد تفاعلي</td>
          <td>تجميع الروبوت في 10 خطوات وقيادته أمام العوائق بحساس HC-SR04</td>
        </tr>
        <tr>
          <td>محاكاة الدوائر وأجهزة القياس</td>
          <td>محلل دوائر SPICE + لوحة Breadboard + أفوميتر FLUKE وراسم إشارة</td>
          <td>قياس الجهد والمقاومة والموجات بدون أي تلف للقطع المادية</td>
        </tr>
        <tr>
          <td>الأتمتة والتحكم الصناعي</td>
          <td>موالفة PID لحظية، ذراع 6-DOF بمصفوفات DH، PLC Ladder والنيوماتيك</td>
          <td>تغطية كاملة لمختبرات المستويات المتقدمة ومشاريع التخرج</td>
        </tr>
        <tr>
          <td>الذكاء الاصطناعي والتقارير</td>
          <td>مشرف هندسي بالذكاء الاصطناعي + مولّد تقارير معملية PDF مخصصة</td>
          <td>إجابات فورية واقتراح بدائل السوق اليمني وطباعة تقارير باسم الجامعة</td>
        </tr>
        <tr>
          <td>الأداء وتجربة المستخدم والـ SEO</td>
          <td>واجهة بطاقات مربعة متجاوبة للوضعين الفاتح والداكن وأرشفة محركات البحث</td>
          <td>سرعة وصول عالية من الهاتف وسهولة ظهور على engaseel-lab.online</td>
        </tr>
      </tbody>
    </table>
  </section>
${pricingSectionHtml}
${portfolioFooterHtml}
</article>`;

  const embedCode = options.includeStyles ? `${SCOPED_ARTICLE_CSS}\n${articleBody}` : articleBody;

  if (options.mode === 'embed') {
    return embedCode;
  }

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>المختبرات والمعامل الذكيه في اليمن — أحد أعمال شركة رقيب برو للبرمجة والتسويق الرقمي</title>
  <meta name="description" content="تعرّف على منصة المختبرات والمعامل الذكيه في اليمن (engaseel-lab.online) التي طوّرتها شركة رقيب برو للبرمجة والتسويق الرقمي (rqeebpro.online) لتوفير 14 مختبراً هندسياً ثلاثي الأبعاد لطلاب الميكاترونكس." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet" />
${options.includeStyles ? SCOPED_ARTICLE_CSS : ''}
</head>
<body style="margin:0;padding:24px 16px;background:#f1f5f9;">
${articleBody}
</body>
</html>`;
}
