import { Link } from "react-router";
import Iconify from "./Iconify";
import { RUNTIMES_LOGOS } from "~/consts";
import moment from "moment";

interface AppCardProps {
    project_id: string;
    app: App;
}

export default function AppCard({ project_id, app }: AppCardProps) {
    return (
        <Link to={`/projects/${project_id}/apps/${app.id}`} className="w-full flex flex-col border border-border hover:shadow-lg cursor-pointer rounded-lg px-8 py-4 gap-1">
            <div className="flex items-center gap-2">
                <div className="text-balance font-semibold hover:underline">{app.name}</div>
                <div className="flex items-center gap-1">

                    <Iconify icon={RUNTIMES_LOGOS[app.runtime]} size={16} />
                    <div className="text-black text-xs">{app.runtime}</div>
                </div>
                <div className="grow"></div>
                <div className="text-gray-600 text-xs">{moment(app.created_at).format("dddd DD, MMMM YYYY HH:MM:ss")}</div>
            </div>
        </Link>
    )
}