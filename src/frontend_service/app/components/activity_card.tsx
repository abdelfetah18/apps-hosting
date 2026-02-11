import { BUILD_STATUS_COLORS, BUILD_STATUS_ICONS, DEPLOYMENT_STATUS_COLORS, DEPLOYMENT_STATUS_ICONS } from "~/consts";
import Iconify from "./Iconify";
import moment from "moment";

interface ActivityCardProps {
    activity: Activity;
}

export default function ActivityCard({ activity }: ActivityCardProps) {
    const isDeployment = activity.type == "deployment";

    return (
        <div className="flex items-center border-b last:border-b-0 border-gray-400 p-4">
            {
                isDeployment ? (
                    <div className={`flex items-center gap-1 ${DEPLOYMENT_STATUS_COLORS[activity.status]} px-4`}>
                        <Iconify icon={DEPLOYMENT_STATUS_ICONS[activity.status]} />
                    </div>
                ) : (
                    <div className={`flex items-center gap-1 ${BUILD_STATUS_COLORS[activity.status]} px-4`}>
                        <Iconify icon={BUILD_STATUS_ICONS[activity.status]} />
                    </div>
                )
            }
            {
                isDeployment ? (
                    <div className="text-sm text-gray-900">Deploy live for <span className="underline cursor-pointer hover:text-purple-800">{activity.build_id}</span></div>
                ) : (
                    <div className="text-sm text-gray-900">Build {activity.status} <a className="underline cursor-pointer hover:text-purple-800">{activity.commit_hash}</a></div>
                )
            }
            <div className="grow"></div>
            <div className="text-xs text-gray-600">{moment(activity.created_at).fromNow()}</div>
        </div>
    );
}