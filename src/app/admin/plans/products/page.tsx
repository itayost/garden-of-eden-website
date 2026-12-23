import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/admin/lists/BackLink";
import { verifyAdmin } from "@/lib/actions/shared";
import { listProductsAction } from "@/features/plans/lib/actions/admin-products";
import { ProductsClient } from "@/features/plans/components/admin/ProductsClient";

export const metadata: Metadata = { title: "קטלוג מסלולים | Garden of Eden" };

export default async function AdminProductsPage() {
  const { error } = await verifyAdmin();
  if (error) redirect("/admin");
  const products = await listProductsAction();
  return (
    <div className="space-y-3 lg:space-y-4">
      <h1 className="sr-only">קטלוג מסלולים</h1>
      <div>
        <BackLink href="/admin/plans">מסלולים</BackLink>
        <p className="text-sm text-muted-foreground">
          המחירים והתנאים שמוצגים בדפי הנחיתה ובעמוד ההרשמה של כל סניף
        </p>
      </div>
      <ProductsClient initialProducts={products} />
    </div>
  );
}
