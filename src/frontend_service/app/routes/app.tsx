import type { Route } from "./+types/app";
import { Link } from "react-router";
import useApp from "~/hooks/useApp";
import { useEffect } from "react";
import Iconify from "~/components/Iconify";
import { BUILD_STATUS_COLORS, BUILD_STATUS_ICONS, DEPLOYMENT_STATUS_COLORS, DEPLOYMENT_STATUS_ICONS, RUNTIMES_LOGOS } from "~/consts";
import moment from "moment";
import { toActivityList } from "../helpers/utils";
import ActivityCard from "~/components/activity_card";
import ActivityList from "~/components/ActivityList";

export default function App({ params }: Route.ComponentProps) {
    const {
        isLoading,
        app, deployments, builds,
        loadApp, reDeployApp,
    } = useApp(params.project_id, params.app_id);

    const reDeployHandler = () => {
        reDeployApp();
    }

    useEffect(() => {
        loadApp();
    }, []);

    const copyToClipboardHandler = () => {
        navigator.clipboard.writeText(`https://${app?.domain_name}`);
    }

    return (
        <div className="w-full flex flex-col px-16 py-8 overflow-auto">
            <div className="w-full flex flex-col gap-2">
                {
                    isLoading && (<div>Loading...</div>)
                }
                {
                    app && (
                        <div className="flex flex-col gap-4">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="text-xl text-balance font-semibold">{app.name}</div>
                                    <div className="flex items-center gap-1">
                                        <Iconify icon={RUNTIMES_LOGOS[app.runtime]} size={16} />
                                        <div className="text-black text-xs">{app.runtime}</div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div onClick={reDeployHandler} className="w-fit text-white bg-black px-8 py-2 cursor-pointer active:scale-105 select-none duration-300 hover:bg-red-500 rounded-lg">ReDeploy</div>
                                </div>
                            </div>

                            <div className="flex items-center gap-1">
                                <Iconify icon="mdi:github" size={16} />
                                <Link to={app.repo_url} target="_blank" className="text-gray-800 text-xs underline">{app.repo_url}</Link>
                            </div>
                            <div className="flex items-center gap-1 text-purple-700">
                                <Link to={`https://${app.domain_name}`} target="_blank" className="text-xs underline">{`https://${app.domain_name}`}</Link>
                                <div className="cursor-pointer active:scale-110 duration-300 select-none" onClick={copyToClipboardHandler}>
                                    <Iconify icon="lucide:copy" size={16} />
                                </div>
                            </div>

                            <ActivityList activities={toActivityList(builds, deployments)} />
                        </div>
                    )
                }
            </div>
        </div>
    );
}
