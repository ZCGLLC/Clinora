import { redirect } from "next/navigation";

export default function RevenueCalculatorRedirect() {
  redirect("/earnings-calculator?role=clinic");
}
