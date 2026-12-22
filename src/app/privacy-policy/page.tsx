import type { Metadata } from "next";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { MotionProvider } from "@/components/MotionProvider";

export const metadata: Metadata = {
  title: "מדיניות פרטיות - Garden of Eden",
  description: "מדיניות הפרטיות של אקדמיית Garden of Eden",
};

export default function PrivacyPolicyPage() {
  return (
    <MotionProvider>
      <main id="main-content" tabIndex={-1} className="outline-none bg-paper min-h-screen">
        <Navbar solid />

        <div className="container mx-auto px-6 py-24 max-w-4xl">
          <h1 className="text-4xl font-bold mb-12 text-ink">מדיניות פרטיות</h1>

          <div className="space-y-8 text-gray-700 leading-relaxed">
            <p className="text-lg">
              עודכן לאחרונה: דצמבר 2026
            </p>

            <section>
              <h2 className="text-2xl font-bold mb-4 text-ink">כללי</h2>
              <p>
                Garden of Eden (&quot;האקדמיה&quot;, &quot;אנחנו&quot;) מכבדת את פרטיות המשתמשים
                באתר ובשירותים שלנו. מדיניות פרטיות זו מסבירה כיצד אנו אוספים, משתמשים
                ומגנים על המידע האישי שלכם.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4 text-ink">איסוף מידע</h2>
              <p className="mb-4">אנו אוספים את סוגי המידע הבאים:</p>
              <ul className="list-disc list-inside space-y-2 mr-4">
                <li>מידע אישי: שם, כתובת דוא&quot;ל, מספר טלפון</li>
                <li>מידע על ספורטאים: גיל, מיקום משחק, קבוצה</li>
                <li>נתוני ביצועים והערכות אימון</li>
                <li>מידע טכני: כתובת IP, סוג דפדפן, זמני גישה</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4 text-ink">שימוש במידע</h2>
              <p className="mb-4">אנו משתמשים במידע שנאסף למטרות הבאות:</p>
              <ul className="list-disc list-inside space-y-2 mr-4">
                <li>מתן שירותי אימון ומעקב התקדמות</li>
                <li>יצירת קשר ותמיכה</li>
                <li>שיפור השירותים שלנו</li>
                <li>שליחת עדכונים ומידע רלוונטי (בהסכמתכם)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4 text-ink">אבטחת מידע</h2>
              <p>
                אנו נוקטים באמצעי אבטחה מתקדמים להגנה על המידע שלכם, כולל הצפנה,
                גישה מוגבלת ואחסון מאובטח. עם זאת, אין אפשרות להבטיח אבטחה מוחלטת
                בהעברת מידע באינטרנט.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4 text-ink">שיתוף מידע עם צדדים שלישיים</h2>
              <p>
                איננו מוכרים את המידע האישי שלכם. ייתכן שנשתף מידע עם ספקי שירות
                הפועלים מטעמנו, תוך הקפדה על סודיות ואבטחת המידע.
              </p>
              <p className="mt-4">
                כדי למדוד את הפרסום שלנו בפייסבוק ובאינסטגרם אנו משתמשים בפיקסל של
                חברת Meta בדפי השיווק ובדף ההרשמה. Meta מקבלת מידע על הביקור בדפים
                האלה, כמו הדף שנצפה, לחיצה על קישור לוואטסאפ או לטלפון, כתובת ה-IP
                וסוג הדפדפן. אחרי תשלום באתר היא מקבלת גם את סכום הרכישה ואת הטלפון
                והאימייל של ההורה המשלם בצורה מוצפנת (Hash). איננו מעבירים ל-Meta
                פרטים על הילדים, מידע רפואי או פרטי אשראי. הפיקסל אינו פועל באזור
                האישי.
              </p>
              <p className="mt-4">
                אם השארתם פרטים בטופס שלנו בפייסבוק או באינסטגרם, אנו מעדכנים את
                Meta באיזה שלב הפנייה: שהתקבלה, שעניתם על השאלון שלנו או שנרשמתם
                אלינו. העדכון נשלח לפי מספר הפנייה ש-Meta עצמה נתנה לה, בלי שמות,
                טלפונים או פרטים על הילדים.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4 text-ink">זכויותיכם</h2>
              <p className="mb-4">יש לכם את הזכויות הבאות בנוגע למידע האישי שלכם:</p>
              <ul className="list-disc list-inside space-y-2 mr-4">
                <li>גישה למידע שנאסף עליכם</li>
                <li>תיקון מידע שגוי</li>
                <li>מחיקת המידע (בכפוף למגבלות חוקיות)</li>
                <li>התנגדות לעיבוד המידע</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4 text-ink">עוגיות (Cookies)</h2>
              <p>
                האתר שלנו משתמש בעוגיות לשיפור חווית המשתמש, לצורכי ניתוח ולמדידת
                הפרסום שלנו, כולל עוגיות של Meta. ניתן
                לשנות את הגדרות הדפדפן כדי לחסום עוגיות, אך הדבר עלול להשפיע על
                פונקציונליות האתר.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4 text-ink">יצירת קשר</h2>
              <p>
                לשאלות או בקשות בנוגע לפרטיות, ניתן לפנות אלינו בטלפון{" "}
                <a href="tel:+972525779446" className="font-medium text-ink underline decoration-brand-lime decoration-2 underline-offset-4 hover:decoration-ink">
                  052-577-9446
                </a>{" "}
                או דרך{" "}
                <a
                  href="https://wa.me/972525779446"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-ink underline decoration-brand-lime decoration-2 underline-offset-4 hover:decoration-ink"
                >
                  וואטסאפ
                </a>
                .
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4 text-ink">שינויים במדיניות</h2>
              <p>
                אנו עשויים לעדכן מדיניות זו מעת לעת. שינויים מהותיים יפורסמו באתר
                ויכנסו לתוקף מיד עם פרסומם.
              </p>
            </section>
          </div>
        </div>

        <Footer />
      </main>
    </MotionProvider>
  );
}
