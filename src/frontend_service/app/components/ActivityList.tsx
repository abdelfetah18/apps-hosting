import ActivityCard from "./activity_card";

interface ActivityListProps {
    activities: Array<Activity>;
}

export default function ActivityList({ activities }: ActivityListProps) {
    return (
        <div className="w-full flex flex-col border border-gray-400 rounded-lg">
            {
                activities.map((activity, index) => {
                    return <ActivityCard key={index} activity={activity} />
                })
            }
        </div>
    )
}