import { Link } from "react-router";
import { User, Wrench, Utensils, Heart, ArrowLeft } from "lucide-react";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";

export default function RoleSelectionPage() {
  const roles = [
    {
      id: "customer",
      title: "Customer",
      description: "Book local services from verified providers",
      icon: User,
      color: "from-blue-500 to-indigo-500",
      link: "/login?role=customer"
    },
    {
      id: "provider",
      title: "Service Provider",
      description: "Offer your services and earn income",
      icon: Wrench,
      color: "from-purple-500 to-pink-500",
      link: "/login?role=provider"
    },
    {
      id: "foodDonor",
      title: "Food Donor",
      description: "Donate surplus food to help the community",
      icon: Utensils,
      color: "from-green-500 to-emerald-500",
      link: "/login?role=foodDonor"
    },
    {
      id: "ngo",
      title: "NGO / Charity",
      description: "Collect donated food for those in need",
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
              Back to Home
            </Button>
          </Link>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Choose Your Role</h1>
          <p className="text-xl text-gray-600">
            Select how you'd like to participate in the CommunityLink platform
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
                      <h3 className="text-2xl font-bold mb-2 group-hover:text-blue-600 transition-colors">
                        {role.title}
                      </h3>
                      <p className="text-gray-600 mb-4">{role.description}</p>
                      <Button variant="outline" className="group-hover:bg-blue-50 group-hover:border-blue-600 group-hover:text-blue-600">
                        Continue as {role.title}
                      </Button>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>

        {/* New Provider Notice */}
        <Card className="mt-8 p-6 bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
              <Wrench className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold mb-2">New Service Provider?</h3>
              <p className="text-gray-700 mb-3">
                Join our platform and get special benefits! First-time providers receive incentives 
                on their first 10 orders. Registration fee: ₹139 (one-time)
              </p>
              <Link to="/register-provider">
                <Button className="bg-purple-600 hover:bg-purple-700">
                  Register as New Provider
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
