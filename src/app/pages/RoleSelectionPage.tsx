import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { User, Wrench, Utensils, Heart, ArrowLeft } from "lucide-react";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";

export default function RoleSelectionPage() {
  const { t } = useTranslation();
  const roles = [
    {
      id: "customer",
      title: t('common.roleCustomer'),
      description: t('common.descCustomer'),
      icon: User,
      color: "from-orange-400 to-rose-400",
      link: "/login?role=customer"
    },
    {
      id: "provider",
      title: t('common.roleProvider'),
      description: t('common.descProvider'),
      icon: Wrench,
      color: "from-amber-400 to-pink-500",
      link: "/login?role=provider"
    },
    {
      id: "foodDonor",
      title: t('common.roleFoodDonor'),
      description: t('common.descFoodDonor'),
      icon: Utensils,
      color: "from-green-500 to-emerald-500",
      link: "/login?role=foodDonor"
    },
    {
      id: "ngo",
      title: t('common.roleNGO'),
      description: t('common.descNGO'),
      icon: Heart,
      color: "from-orange-500 to-red-500",
      link: "/login?role=ngo"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link to="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('common.backHome')}
            </Button>
          </Link>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">{t('common.chooseRole')}</h1>
          <p className="text-xl text-gray-600">
            {t('common.chooseRoleDesc')}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {roles.map((role) => {
            const Icon = role.icon;
            return (
              <Link to={role.link} key={role.id}>
                <Card className="p-8 hover:shadow-xl transition-all duration-300 cursor-pointer group border-2 hover:border-gray-300">
                  <div className="flex items-start gap-6">
                    <div className={`w-16 h-16 bg-gradient-to-br ${role.color} rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform`}>
                      <Icon className="h-8 w-8 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-2xl font-bold mb-2 group-hover:text-orange-500 transition-colors">
                        {role.title}
                      </h3>
                      <p className="text-gray-600 mb-4">{role.description}</p>
                      <Button variant="outline" className="group-hover:bg-orange-50 group-hover:border-orange-500 group-hover:text-orange-500">
                        {t('common.continueAs', { role: role.title })}
                      </Button>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>

        {/* New Provider Notice */}
        <Card className="mt-8 p-6 bg-gradient-to-r from-amber-50 to-pink-50 border-purple-200">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-amber-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <Wrench className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold mb-2">{t('common.newProviderQ')}</h3>
              <p className="text-gray-700 mb-3">
                Join our platform and get special benefits! First-time providers receive incentives 
                on their first 10 orders. Registration fee: ₹139 (one-time)
              </p>
              <Link to="/register-provider">
                <Button className="bg-amber-500 hover:bg-amber-600">
                  {t('common.registerNewProvider')}
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
