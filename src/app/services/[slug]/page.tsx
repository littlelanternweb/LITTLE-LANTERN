import { permanentRedirect } from "next/navigation";

export default async function ServiceSlugRedirect(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  permanentRedirect(`/categories/${slug}`);
}
