import { feed } from "../../blog";

export const dynamic = "force-static";

export const GET = () => feed("id");
