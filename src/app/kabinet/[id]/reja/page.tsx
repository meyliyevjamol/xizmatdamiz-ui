import { can, requireMember } from "@/lib/access";
import { JourneyBoard } from "@/components/journey/journey-board";
import { PageTitle } from "@/components/ui/card";

export const metadata = { title: "Reja" };

export default async function PlanPage({ params, searchParams }: PageProps<"/kabinet/[id]/reja">) {
  const { id } = await params;
  const { yangi } = await searchParams;
  const { member, wedding } = await requireMember(id);
  return (
    <>
      <PageTitle title="Yo‘l xaritasi" />
      <JourneyBoard
        key={wedding.stage}
        weddingId={id}
        stage={wedding.stage}
        done={wedding.journeyDone}
        region={wedding.region}
        mySide={member.side}
        canEdit={can.edit(member)}
        isNew={yangi === "1"}
      />
    </>
  );
}
