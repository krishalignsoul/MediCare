import Container from "@/components/Container/Container";
import { forHospitals } from "@/content/LandingPanel/Home/forHospitals";
import { cn } from "@/lib/utils";
import ClinicModel from "./ClinicModel";

const { desk } = forHospitals;

const statusStyles: Record<string, string> = {
  Done: "text-body",
  "With doctor": "font-semibold text-garnet",
  Waiting: "font-semibold text-ice-deep",
  "Not here yet": "text-body",
};

export default function ForHospitals() {
  return (
    <section id="hospitals" className="mt-24 bg-ice py-20 sm:mt-28 sm:py-28">
      <Container>
        <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <div>
            <h2 className="text-[clamp(2.25rem,1.4rem+2.9vw,4rem)] font-medium leading-[1.02] tracking-[-0.04em] text-balance">
              {forHospitals.title}
            </h2>
            <p className="mt-6 max-w-[48ch] text-lead text-body">{forHospitals.text}</p>
          </div>
          <ClinicModel className="-mx-5 aspect-square sm:mx-0 lg:-my-16 lg:-mr-12" />
        </div>

        <div className="mt-12 grid items-center gap-14 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-20">
          <div className="rounded-3xl bg-white p-5 shadow-[0_40px_80px_-40px_rgb(43_82_136/0.6)] sm:p-7">
            <p className="text-xl font-semibold tracking-[-0.02em]">{desk.title}</p>
            <p className="text-body">{desk.text}</p>
            <table className="mt-4 w-full text-left text-[0.9375rem] sm:text-base">
              <thead className="text-body">
                <tr className="border-b border-line">
                  <th scope="col" className="py-2.5 pr-3 font-medium">{desk.columns.number}</th>
                  <th scope="col" className="py-2.5 pr-3 font-medium">{desk.columns.patient}</th>
                  <th scope="col" className="hidden py-2.5 pr-3 font-medium sm:table-cell">{desk.columns.doctor}</th>
                  <th scope="col" className="py-2.5 pr-3 font-medium">{desk.columns.time}</th>
                  <th scope="col" className="py-2.5 font-medium">{desk.columns.status}</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {desk.rows.map((row) => (
                  <tr key={row.patient} className="border-b border-line last:border-0">
                    <td className="py-3.5 pr-3 font-semibold">{row.number}</td>
                    <td className="py-3.5 pr-3">{row.patient}</td>
                    <td className="hidden py-3.5 pr-3 sm:table-cell">{row.doctor}</td>
                    <td className="py-3.5 pr-3">{row.time}</td>
                    <td className={cn("py-3.5", statusStyles[row.status])}>{row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="grid gap-8">
            {forHospitals.points.map((point) => (
              <div key={point.title}>
                <dt className="text-2xl font-semibold tracking-[-0.025em]">{point.title}</dt>
                <dd className="mt-2 max-w-[44ch] text-lead text-body">{point.text}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-20 border-t border-ice-deep/25 pt-10">
          <h3 className="text-2xl font-semibold tracking-[-0.025em]">{forHospitals.joinTitle}</h3>
          <ol className="mt-5 grid list-inside list-decimal gap-x-12 gap-y-3 text-lead text-body marker:font-semibold marker:text-ice-deep lg:grid-cols-3">
            {forHospitals.join.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}
